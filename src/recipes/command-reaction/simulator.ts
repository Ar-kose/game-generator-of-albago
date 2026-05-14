import type { SimState } from '@/lib/types';
import type { MotionResult } from '@/lib/motion-classifier';

interface CommandReactionExtension {
  currentCommandIndex: number;
  commandStartPhaseMs: number;
  lastProcessedMotion: string | null;
}

export function createCommandReactionState(): Record<string, any> {
  return {
    currentCommandIndex: 0,
    commandStartPhaseMs: 0,
    lastProcessedMotion: null,
  };
}

export function commandReactionTick(
  state: SimState,
  pkg: any,
  motion: MotionResult,
  deltaMs: number,
): SimState {
  const next = { ...state } as SimState & CommandReactionExtension;
  const commands: Array<{ prompt: string; expectedMotion: string; successScore: number; failPenalty: number }> =
    pkg.rules?.commands || [];
  const commandEveryMs = pkg.rules?.commandEveryMs || 3000;
  const now = next.phaseElapsedMs;

  if (commands.length === 0) return next;

  const commandIndex = next.currentCommandIndex % commands.length;
  const elapsed = now - next.commandStartPhaseMs;

  // Auto-advance on timeout (failPenalty applied)
  if (elapsed >= commandEveryMs) {
    next.score = Math.max(0, next.score + (commands[commandIndex].failPenalty || 0));
    next.combo = 0;
    next.currentCommandIndex = (next.currentCommandIndex + 1) % commands.length;
    next.commandStartPhaseMs = now;
    next.lastEvent = `Süre doldu! ${commands[commandIndex].failPenalty || 0} puan`;
    next.lastProcessedMotion = null;
    return next;
  }

  // Process motion on change (debounce)
  const currentMotion = motion.motion || (next.bodyInFrame ? null : 'USER_OUT_OF_FRAME');
  if (motion.confidence > 0.5 && currentMotion !== next.lastProcessedMotion) {
    next.lastProcessedMotion = currentMotion;

    if (currentMotion === commands[commandIndex].expectedMotion) {
      // Correct motion
      next.score += commands[commandIndex].successScore;
      next.combo++;
      next.maxCombo = Math.max(next.maxCombo, next.combo);
      next.currentCommandIndex = (next.currentCommandIndex + 1) % commands.length;
      next.commandStartPhaseMs = now;
      next.lastEvent = `Doğru! ${currentMotion} → +${commands[commandIndex].successScore}`;
    } else if (currentMotion !== 'USER_OUT_OF_FRAME') {
      // Wrong motion — apply failPenalty
      next.score = Math.max(0, next.score + (commands[commandIndex].failPenalty || 0));
      next.combo = 0;
      next.currentCommandIndex = (next.currentCommandIndex + 1) % commands.length;
      next.commandStartPhaseMs = now;
      next.lastEvent = `Yanlış! ${commands[commandIndex].failPenalty || 0} puan`;
    }
  }

  return next;
}
