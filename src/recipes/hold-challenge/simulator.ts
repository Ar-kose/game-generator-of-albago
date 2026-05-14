import type { SimState } from '@/lib/types';
import type { MotionResult } from '@/lib/motion-classifier';

interface HoldChallengeExtension {
  holdPhase: 'NOT_STARTED' | 'HOLDING' | 'BROKEN';
  holdStartMs: number;
  totalHoldMs: number;
  consecutiveViolations: number;
}

export function createHoldChallengeState(): Record<string, any> {
  return {
    holdPhase: 'NOT_STARTED' as const,
    holdStartMs: 0,
    totalHoldMs: 0,
    consecutiveViolations: 0,
  };
}

export function holdChallengeTick(
  state: SimState,
  pkg: any,
  motion: MotionResult,
  deltaMs: number,
): SimState {
  const next = { ...state } as SimState & HoldChallengeExtension;
  const hold = pkg.rules?.hold;
  if (!hold) return next;

  const targetHoldSec = hold.targetHoldSec || 30;
  const graceMs = hold.graceMs || 500;
  const minConfidence = hold.minConfidence || 0.6;
  const targetHoldMs = targetHoldSec * 1000;
  const currentMotion = motion.motion;
  const confidence = motion.confidence;

  const now = next.phaseElapsedMs;
  const isHoldingMotion = currentMotion === 'PLANK_HOLD' && confidence >= minConfidence;
  const isBadForm = currentMotion === 'BAD_FORM' || currentMotion === 'USER_OUT_OF_FRAME';

  switch (next.holdPhase) {
    case 'NOT_STARTED':
      if (isHoldingMotion) {
        next.holdPhase = 'HOLDING';
        next.holdStartMs = now;
        next.lastEvent = 'Plank pozisyonu basladi!';
      }
      break;

    case 'HOLDING':
      if (isHoldingMotion) {
        next.totalHoldMs += deltaMs;
        next.consecutiveViolations = 0;

        if (next.totalHoldMs >= targetHoldMs) {
          next.holdPhase = 'BROKEN';
          const pct = 1.0;
          next.score += Math.round(pct * 100);
          next.lastEvent = `Tebrikler! ${targetHoldSec}s plank tamamlandi!`;
        } else {
          next.lastEvent = `Plank suruyor: ${(next.totalHoldMs / 1000).toFixed(1)}s / ${targetHoldSec}s`;
        }
      } else if (isBadForm) {
        next.consecutiveViolations += deltaMs;
        if (next.consecutiveViolations > graceMs) {
          next.holdPhase = 'BROKEN';
          next.lastEvent = 'Plank pozisyonu kaybedildi!';
        } else {
          next.lastEvent = 'Durusunu duzelt!';
        }
      } else {
        next.consecutiveViolations += deltaMs;
        if (next.consecutiveViolations > graceMs) {
          next.holdPhase = 'BROKEN';
          next.lastEvent = 'Plank pozisyonu kaybedildi!';
        }
      }
      break;

    case 'BROKEN':
      // Terminal state; no further transitions
      break;
  }

  return next;
}
