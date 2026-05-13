import type { AlbaGoGamePackage, Motion, TestPhase } from './types';
import type { MotionResult } from './motion-classifier';

export interface SimState {
  phase: TestPhase;
  score: number;
  combo: number;
  maxCombo: number;
  countdownValue: number;
  elapsedMs: number;
  phaseElapsedMs: number;
  detectedMotion: Motion | null;
  bodyInFrame: boolean;
  bodyStableMs: number;
  currentCommandIndex: number;
  currentStepIndex: number;
  targetsHit: number;
  targetsMissed: number;
  summary: string | null;
  lastEvent: string;
}

export function createSimState(): SimState {
  return {
    phase: 'IDLE',
    score: 0,
    combo: 0,
    maxCombo: 0,
    countdownValue: 3,
    elapsedMs: 0,
    phaseElapsedMs: 0,
    detectedMotion: null,
    bodyInFrame: false,
    bodyStableMs: 0,
    currentCommandIndex: 0,
    currentStepIndex: 0,
    targetsHit: 0,
    targetsMissed: 0,
    summary: null,
    lastEvent: '',
  };
}

export function tickSimulation(
  state: SimState,
  motionResult: MotionResult,
  pkg: AlbaGoGamePackage,
  deltaMs: number
): SimState {
  const next = { ...state };
  next.elapsedMs += deltaMs;
  next.phaseElapsedMs += deltaMs;
  next.detectedMotion = motionResult.motion;
  next.bodyInFrame = motionResult.motion !== 'USER_OUT_OF_FRAME';

  const requiredStable = pkg.startGate?.stableBodyMs || 1200;
  const countdownDuration = (pkg.startGate?.countdownSec || 3) * 1000;

  switch (next.phase) {
    case 'IDLE':
      if (next.bodyInFrame) {
        next.phase = 'BODY_CHECK';
        next.phaseElapsedMs = 0;
        next.bodyStableMs = 0;
        next.lastEvent = 'Vücut algılandı, sabit dur...';
      }
      break;

    case 'BODY_CHECK':
      if (!next.bodyInFrame) {
        next.phase = 'BODY_LOST';
        next.phaseElapsedMs = 0;
        next.bodyStableMs = 0;
        next.lastEvent = 'Vücut kadrajdan çıktı!';
        break;
      }
      next.bodyStableMs += deltaMs;
      if (next.bodyStableMs >= requiredStable) {
        next.phase = 'COUNTDOWN';
        next.phaseElapsedMs = 0;
        next.countdownValue = pkg.startGate?.countdownSec || 3;
        next.lastEvent = `${next.countdownValue}`;
      }
      break;

    case 'BODY_LOST':
      if (next.bodyInFrame) {
        next.phase = 'BODY_CHECK';
        next.phaseElapsedMs = 0;
        next.bodyStableMs = 0;
        next.lastEvent = 'Vücut tekrar algılandı.';
      }
      break;

    case 'COUNTDOWN':
      if (!next.bodyInFrame && pkg.startGate?.resetCountdownOnBodyLost) {
        next.phase = 'BODY_LOST';
        next.phaseElapsedMs = 0;
        next.lastEvent = 'Vücut kadrajdan çıktı, geri sayım sıfırlandı!';
        break;
      }
      {
        const remaining = countdownDuration - next.phaseElapsedMs;
        const newCountdown = Math.max(0, Math.ceil(remaining / 1000));
        if (newCountdown < next.countdownValue) {
          next.countdownValue = newCountdown;
          if (newCountdown > 0) {
            next.lastEvent = String(newCountdown);
          }
        }
        if (next.phaseElapsedMs >= countdownDuration) {
          next.phase = 'PLAYING';
          next.phaseElapsedMs = 0;
          next.countdownValue = 0;
          next.lastEvent = 'OYUN BAŞLADI!';
        }
      }
      break;

    case 'PLAYING':
      if (!next.bodyInFrame) {
        next.lastEvent = 'Vücut kadrajdan çıktı!';
      }
      if (motionResult.motion && motionResult.confidence > 0.6) {
        processMotion(next, motionResult, pkg);
      }
      break;

    case 'COMPLETE':
      break;
  }

  // Check game duration in PLAYING phase
  if (next.phase === 'PLAYING' && next.phaseElapsedMs >= pkg.game.durationSec * 1000) {
    next.phase = 'COMPLETE';
    next.summary = `Oyun bitti! Skor: ${next.score}, Maks Combo: x${next.maxCombo}`;
    next.lastEvent = next.summary;
  }

  return next;
}

function processMotion(state: SimState, motionResult: MotionResult, pkg: AlbaGoGamePackage) {
  const motion = motionResult.motion!;
  const template = pkg.game.template;

  if (template === 'FRUIT_SLASH' || template === 'DODGE_RUN') {
    const bindings = pkg.rules.motionBindings || [];

    for (const binding of bindings) {
      if (binding.motion === motion) {
        switch (binding.action) {
          case 'SLASH_TARGET':
          case 'HIT_BONUS':
            state.score += pkg.scoring.baseCorrect;
            state.combo++;
            state.maxCombo = Math.max(state.maxCombo, state.combo);
            state.targetsHit++;
            if (state.combo > 1) {
              state.score += pkg.scoring.comboBonus * Math.min(state.combo, pkg.scoring.maxCombo);
            }
            state.lastEvent = `${motion} → +${pkg.scoring.baseCorrect}`;
            return;
          case 'PENALTY':
            state.score = Math.max(0, state.score + pkg.scoring.badFormPenalty);
            state.combo = 0;
            state.lastEvent = `Kötü form! (${pkg.scoring.badFormPenalty})`;
            return;
          case 'DODGE_LOW':
          case 'DODGE_WIDE':
            state.score += pkg.scoring.baseCorrect;
            state.combo++;
            state.maxCombo = Math.max(state.maxCombo, state.combo);
            state.lastEvent = `${motion} → Kaçış (+${pkg.scoring.baseCorrect})`;
            return;
          case 'SCORE':
          case 'COMBO':
            state.score += pkg.scoring.baseCorrect;
            state.combo++;
            state.maxCombo = Math.max(state.maxCombo, state.combo);
            state.lastEvent = `${motion} → +${pkg.scoring.baseCorrect}`;
            return;
        }
      }
    }

    if (motion === 'BAD_FORM') {
      state.score = Math.max(0, state.score + pkg.scoring.badFormPenalty);
      state.combo = 0;
      state.lastEvent = `Kötü form! (${pkg.scoring.badFormPenalty})`;
    }
  }

  if (template === 'SCENE_PLAY') {
    const commands = pkg.rules.commands || [];
    if (commands.length > 0) {
      const current = commands[state.currentCommandIndex % commands.length];

      if (motion === current.expectedMotion || (current.expectedMotion === 'STAND' && motion === null)) {
        state.score += current.successScore;
        state.combo++;
        state.maxCombo = Math.max(state.maxCombo, state.combo);
        state.currentCommandIndex++;
        state.lastEvent = `Doğru! "${current.prompt}" → +${current.successScore}`;
      } else if (motion !== 'USER_OUT_OF_FRAME') {
        state.score = Math.max(0, state.score + current.failPenalty);
        state.combo = 0;
        state.currentCommandIndex++;
        state.lastEvent = `Yanlış! "${current.prompt}" bekleniyordu → ${current.failPenalty}`;
      }
    }
  }

  if (template === 'FIT_CHALLENGE') {
    const steps = pkg.rules.steps || [];
    if (steps.length > 0 && state.currentStepIndex < steps.length) {
      const current = steps[state.currentStepIndex];

      if (motion === current.motion) {
        state.score += pkg.scoring.baseCorrect;
        state.combo++;
        state.maxCombo = Math.max(state.maxCombo, state.combo);
        state.lastEvent = `${current.title} → +${pkg.scoring.baseCorrect}`;
      }

      if (state.phaseElapsedMs >= current.durationSec * 1000) {
        state.currentStepIndex++;
        state.phaseElapsedMs = 0;
        if (state.currentStepIndex >= steps.length) {
          state.phase = 'COMPLETE';
          state.summary = `Tüm egzersizler tamamlandı! Skor: ${state.score}`;
          state.lastEvent = state.summary;
        } else {
          state.lastEvent = `Sıradaki: ${steps[state.currentStepIndex].title}`;
        }
      }
    }
  }
}
