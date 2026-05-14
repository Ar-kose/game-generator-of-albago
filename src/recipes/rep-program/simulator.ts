import type { SimState } from '@/lib/types';
import type { MotionResult } from '@/lib/motion-classifier';

interface RepProgramExtension {
  currentStepIndex: number;
  stepElapsedMs: number;
  repCount: number;
  lastProcessedMotion: string | null;
  stepRepCooldownMs: number;
}

const REP_COOLDOWN_MS = 500;

export function createRepProgramState(): Record<string, any> {
  return {
    currentStepIndex: 0,
    stepElapsedMs: 0,
    repCount: 0,
    lastProcessedMotion: null,
    stepRepCooldownMs: REP_COOLDOWN_MS, // start ready to count
  };
}

export function repProgramTick(
  state: SimState,
  pkg: any,
  motion: MotionResult,
  deltaMs: number,
): SimState {
  const next = { ...state } as SimState & RepProgramExtension;
  const steps: any[] = pkg.rules?.steps || [];
  if (steps.length === 0) return next;

  // Initialize extension properties from state (with defaults for first tick)
  next.currentStepIndex = state.currentStepIndex ?? 0;
  next.stepElapsedMs = state.stepElapsedMs ?? 0;
  next.repCount = state.repCount ?? 0;
  next.lastProcessedMotion = state.lastProcessedMotion ?? null;
  next.stepRepCooldownMs = state.stepRepCooldownMs ?? REP_COOLDOWN_MS;

  // All steps completed
  if (next.currentStepIndex >= steps.length) {
    next.phase = 'COMPLETE';
    next.summary = `Toplam ${next.repCount} tekrar | Skor: ${next.score}`;
    next.lastEvent = 'Tüm egzersizler tamamlandı!';
    return next;
  }

  const currentStep = steps[next.currentStepIndex];

  // Accumulate timers
  next.stepElapsedMs += deltaMs;
  next.stepRepCooldownMs += deltaMs;

  // Determine effective motion:
  // Rest steps (targetReps === 0) expect STAND
  // Active steps expect the step's motion
  const isRest = currentStep.targetReps === 0;
  const expectedMotion = isRest ? 'STAND' : currentStep.motion;
  const detectedMotion = (motion.motion || (next.bodyInFrame ? 'STAND' : null)) as string | null;

  // Track last processed motion for info
  if (detectedMotion !== next.lastProcessedMotion) {
    next.lastProcessedMotion = detectedMotion;
  }

  // Motion match → count a rep (only for active steps, rest steps just wait)
  const confidenceOk = motion.confidence > 0.5;
  const motionMatch = detectedMotion === expectedMotion && confidenceOk;

  if (motionMatch && !isRest && next.stepRepCooldownMs >= REP_COOLDOWN_MS) {
    next.repCount++;
    const points = pkg.scoring?.baseCorrect || 10;
    next.score += points;
    next.stepRepCooldownMs = 0;
    next.lastEvent = `${detectedMotion} → +${points} (${next.repCount}/${currentStep.targetReps})`;
  } else if (motionMatch && isRest) {
    // Rest step – show resting status
    next.lastEvent = 'Dinleniyor...';
  }

  // Step duration expired → advance to next step
  if (next.stepElapsedMs >= currentStep.durationSec * 1000) {
    next.currentStepIndex++;
    next.stepElapsedMs = 0;
    next.stepRepCooldownMs = REP_COOLDOWN_MS;
    next.lastProcessedMotion = null;

    if (next.currentStepIndex >= steps.length) {
      next.phase = 'COMPLETE';
      next.summary = `Toplam ${next.repCount} tekrar | Skor: ${next.score}`;
      next.lastEvent = 'Tüm egzersizler tamamlandı!';
    } else {
      const nextStep = steps[next.currentStepIndex];
      next.lastEvent = `Sıradaki: ${nextStep.title}`;
    }
  }

  return next;
}
