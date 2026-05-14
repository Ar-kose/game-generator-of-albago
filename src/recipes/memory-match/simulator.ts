import type { SimState } from '@/lib/types';
import type { MotionResult } from '@/lib/motion-classifier';

export function createMemoryMatchState(): Record<string, any> {
  return {
    currentIndex: 0,
    flipped: false,
    matched: 0,
    totalPairs: 0,
    mode: 'MEMORY_MATCH',
    flipTimer: 0,
    autoFlipInterval: 3000,
  };
}

export function memoryMatchTick(
  state: SimState,
  pkg: any,
  _motion: MotionResult,
  deltaMs: number,
): SimState {
  const next = { ...state };

  const template = pkg?.game?.template || 'MEMORY_MATCH';
  const mode = template === 'FLASHCARD' ? 'FLASHCARD' : 'MEMORY_MATCH';
  next.mode = mode;

  const pairs = pkg?.rules?.pairs || [];
  const cards = pkg?.rules?.cards || [];
  const totalPairs = mode === 'FLASHCARD' ? cards.length : pairs.length;
  next.totalPairs = totalPairs;

  if (totalPairs === 0) return next;

  // Advance flip timer
  next.flipTimer = (next.flipTimer || 0) + deltaMs;
  const interval = next.autoFlipInterval || 3000;

  if (mode === 'FLASHCARD') {
    // FLASHCARD: show front text, auto-flip after interval, show back, then advance
    if (!next.flipped) {
      // Currently showing front face
      if (next.flipTimer >= interval) {
        next.flipped = true;
        next.flipTimer = 0;
        const card = cards[next.currentIndex];
        next.lastEvent = `Kart ${next.currentIndex + 1}: ${card?.frontText} → ${card?.backText}`;
        next.matched = (next.matched || 0) + 1;
        next.score = (next.score || 0) + 10;
      }
    } else {
      // Currently showing back face
      if (next.flipTimer >= interval) {
        next.flipped = false;
        next.currentIndex = (next.currentIndex + 1) % totalPairs;
        next.flipTimer = 0;
        if (next.currentIndex === 0) {
          next.phase = 'COMPLETE';
          next.summary = `${totalPairs} kart tamamlandı!`;
        }
      }
    }
  } else {
    // MEMORY_MATCH / MATCH_PAIRS: cycle through pairs in preview
    if (next.flipTimer >= interval) {
      next.flipTimer = 0;
      if (!next.flipped) {
        // Reveal current pair
        next.flipped = true;
        const pair = pairs[next.currentIndex];
        next.lastEvent = `Çift ${next.currentIndex + 1}: ${pair?.left?.text} ↔ ${pair?.right?.text}`;
        next.matched = (next.matched || 0) + 1;
        next.score = (next.score || 0) + 10;
      } else {
        // Hide and advance to next pair
        next.flipped = false;
        next.currentIndex = (next.currentIndex + 1) % totalPairs;
        if (next.currentIndex === 0) {
          next.phase = 'COMPLETE';
          next.summary = `${totalPairs} çift eşleştirildi!`;
        }
      }
    }
  }

  return next;
}
