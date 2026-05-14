import { registerRecipe } from '../registry';
import type { RecipePlugin } from '../types';
import { createQuizState, quizTick } from './simulator';
import { QUIZ_EXAMPLE, QUIZ_RULES } from './agent-prompt';
import { validateQuiz } from './validator';
import { quizToMobileDto } from './mobile-format';
import QuizOverlay from './overlay';

const plugin: RecipePlugin = {
  kind: 'QUIZ',
  displayName: 'Bilgi Yarismasi / Quiz',
  description: 'Sorulari cevapla, puan topla.',
  templates: ['QUIZ', 'TRUE_FALSE'],
  supportedMotions: [],
  cameraRequirement: 'NONE',
  defaultOrientation: 'PORTRAIT',

  getAgentExample: () => QUIZ_EXAMPLE,
  getAgentRules: () => QUIZ_RULES,
  fillDefaults: (pkg: any) => {
    if (!pkg.rules) pkg.rules = {};
    if (!Array.isArray(pkg.rules.questions) || pkg.rules.questions.length === 0) {
      pkg.rules.questions = [
        {
          questionId: 'q1',
          prompt: 'Birinci soru metni?',
          choices: ['Seçenek A', 'Seçenek B', 'Seçenek C', 'Seçenek D'],
          correctIndex: 0,
          points: 10,
          timeLimitSec: 10,
        },
        {
          questionId: 'q2',
          prompt: 'İkinci soru metni?',
          choices: ['Seçenek A', 'Seçenek B', 'Seçenek C', 'Seçenek D'],
          correctIndex: 1,
          points: 10,
          timeLimitSec: 10,
        },
        {
          questionId: 'q3',
          prompt: 'Üçüncü soru metni?',
          choices: ['Seçenek A', 'Seçenek B', 'Seçenek C', 'Seçenek D'],
          correctIndex: 2,
          points: 10,
          timeLimitSec: 10,
        },
      ];
    }
  },

  validate: validateQuiz,

  createSimState: createQuizState,
  tick: quizTick,

  OverlayComponent: QuizOverlay,
  getOverlayProps: (state, pkg) => ({
    questions: (pkg as any)?.rules?.questions || [],
    currentQuestionIndex: (state as any).currentQuestionIndex || 0,
    phase: state.phase,
    answered: (state as any).answered || false,
    lastQuestionCorrect: (state as any).lastQuestionCorrect ?? null,
  }),

  toMobileFormat: quizToMobileDto,
};

registerRecipe(plugin);
