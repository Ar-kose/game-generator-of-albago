import type { SimState } from '@/lib/types';
import type { MotionResult } from '@/lib/motion-classifier';

interface QuizExtension {
  currentQuestionIndex: number;
  questionTimer: number;
  totalCorrect: number;
  answered: boolean;
  lastQuestionCorrect: boolean | null;
  answerShowTimer: number;
}

export function createQuizState(): Record<string, any> {
  return {
    currentQuestionIndex: 0,
    questionTimer: 0,
    totalCorrect: 0,
    answered: false,
    lastQuestionCorrect: null,
    answerShowTimer: 0,
  };
}

export function quizTick(
  state: SimState,
  pkg: any,
  motion: MotionResult,
  deltaMs: number,
): SimState {
  const next = { ...state } as SimState & QuizExtension;
  const questions = pkg.rules?.questions || [];
  if (questions.length === 0) return next;

  const q = questions[next.currentQuestionIndex];
  if (!q) return next;

  const timeLimit = (q.timeLimitSec || 10) * 1000;

  if (!next.answered) {
    // Question is active — count time
    next.questionTimer += deltaMs;

    if (next.questionTimer >= timeLimit) {
      // Time's up — auto-answer
      next.answered = true;
      // Simplified for preview: odd-indexed questions count as correct
      const isCorrect = next.currentQuestionIndex % 2 === 0;
      if (isCorrect) {
        next.score += q.points || 10;
        next.totalCorrect++;
      }
      next.lastQuestionCorrect = isCorrect;
      next.lastEvent = isCorrect
        ? `Doğru! +${q.points || 10} puan`
        : 'Süre doldu! Yanlış cevap.';
      next.answerShowTimer = 0;
    }
  } else {
    // Showing answer feedback — wait 2s then advance
    next.answerShowTimer += deltaMs;
    if (next.answerShowTimer >= 2000) {
      const nextIndex = next.currentQuestionIndex + 1;
      if (nextIndex >= questions.length) {
        // All questions done
        next.lastEvent = `Quiz tamamlandı! ${next.totalCorrect}/${questions.length} doğru`;
      } else {
        next.currentQuestionIndex = nextIndex;
        next.questionTimer = 0;
        next.answered = false;
        next.lastQuestionCorrect = null;
        next.lastEvent = `Soru ${nextIndex + 1}/${questions.length}`;
      }
    }
  }

  return next;
}
