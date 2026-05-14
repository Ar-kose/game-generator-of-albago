import type { AlbaGoGamePackage, SimState } from './types';
import type { MotionResult } from './motion-classifier';
import { getRecipeByTemplate } from '@/recipes/registry';

export function createSimState(): SimState {
  return {
    phase: 'IDLE',
    score: 0,
    combo: 0,
    maxCombo: 0,
    countdownValue: 0,
    phaseElapsedMs: 0,
    bodyInFrame: false,
    summary: null,
    lastEvent: '',
  };
}

export function tickBasePhases(
  prev: SimState,
  pkg: AlbaGoGamePackage,
  deltaMs: number,
  motionResult: MotionResult,
): SimState {
  const next = { ...prev };
  next.bodyInFrame = motionResult.motion !== 'USER_OUT_OF_FRAME';
  next.phaseElapsedMs = prev.phaseElapsedMs + deltaMs;

  switch (prev.phase) {
    case 'IDLE':
      if (next.bodyInFrame) {
        next.phase = 'BODY_CHECK';
        next.phaseElapsedMs = 0;
        next.lastEvent = 'Vücut algılandı, sabit durun...';
      }
      break;

    case 'BODY_CHECK':
      if (!next.bodyInFrame) {
        next.phase = 'BODY_LOST';
        next.lastEvent = 'Vücut kadrajdan çıktı!';
      } else {
        const stableMs = pkg.startGate?.stableBodyMs || 1200;
        if (next.phaseElapsedMs >= stableMs) {
          next.phase = 'COUNTDOWN';
          next.countdownValue = pkg.startGate?.countdownSec || 3;
          next.phaseElapsedMs = 0;
          next.lastEvent = 'Geri sayım başlıyor...';
        }
      }
      break;

    case 'COUNTDOWN': {
      const cdSec = pkg.startGate?.countdownSec || 3;
      const elapsed = next.phaseElapsedMs / 1000;
      next.countdownValue = Math.max(0, cdSec - elapsed);

      if (!next.bodyInFrame && pkg.startGate?.resetCountdownOnBodyLost) {
        next.phase = 'BODY_LOST';
        next.lastEvent = 'Vücut kadrajdan çıktı! Geri sayım sıfırlandı.';
        break;
      }

      if (next.countdownValue <= 0) {
        next.phase = 'PLAYING';
        next.phaseElapsedMs = 0;
        next.countdownValue = 0;
        next.lastEvent = 'OYUN BAŞLADI!';
      }
      break;
    }

    case 'BODY_LOST':
      if (next.bodyInFrame) {
        next.phase = 'BODY_CHECK';
        next.phaseElapsedMs = 0;
        next.lastEvent = 'Vücut tekrar algılandı.';
      }
      break;

    case 'PLAYING':
      if (!next.bodyInFrame) {
        next.lastEvent = 'Vücut kadrajdan çıktı!';
      }
      break;

    case 'COMPLETE':
      break;
  }

  return next;
}

export function tickSimulation(
  prev: SimState,
  motionResult: MotionResult,
  pkg: AlbaGoGamePackage,
  deltaMs: number,
): SimState {
  const recipe = getRecipeByTemplate(pkg.game.template);
  if (!recipe) return prev;

  let next = tickBasePhases(prev, pkg, deltaMs, motionResult);

  // Initialize recipe-specific state on first PLAYING frame
  if (next.phase === 'PLAYING' && prev.phase !== 'PLAYING') {
    Object.assign(next, recipe.createSimState());
  }

  if (next.phase === 'PLAYING') {
    next = recipe.tick(next, pkg, motionResult, deltaMs);
  }

  if (next.phase === 'PLAYING' && next.phaseElapsedMs >= pkg.game.durationSec * 1000) {
    next.phase = 'COMPLETE';
    next.summary = `Skor: ${next.score} | Maks Combo: x${next.maxCombo}`;
    next.lastEvent = 'Oyun tamamlandı!';
  }

  return next;
}
