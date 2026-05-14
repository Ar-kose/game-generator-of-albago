import type { GameDefinitionDto, GameLevelDto } from '@/lib/mobile-types';

export function quizToMobileDto(pkg: any): GameDefinitionDto {
  const slug = pkg.game?.slug || 'quiz';
  const template = pkg.runtimeTarget?.template || 'QUIZ';
  const questions = pkg.rules?.questions || [];
  const totalTime = pkg.game?.durationSec || 120;

  const level: GameLevelDto = {
    levelId: `${slug}-l1`,
    durationSec: totalTime,
    targetScore: questions.length * (questions[0]?.points || 10),
    difficulty: pkg.game?.difficulty || 'MEDIUM',
    motionRules: [],
    interactionRules: [],
    rewardRules: [],
    tasks: [],
    programSteps: [],
    config: {
      questions: questions.map((q: any) => ({
        questionId: q.questionId,
        prompt: q.prompt,
        choices: q.choices,
        correctIndex: q.correctIndex,
        points: q.points || 10,
        timeLimitSec: q.timeLimitSec || 10,
      })),
      timeLimit: totalTime,
    },
    sceneConfig: {},
  };

  return {
    id: '',
    gameKey: slug,
    version: 1,
    template: template as GameDefinitionDto['template'],
    title: pkg.game?.title || 'Quiz',
    description: pkg.game?.description || '',
    minAppVersion: '0.2.0',
    category: pkg.game?.category || 'EDUCATION',
    tags: [],
    orientation: pkg.game?.orientation || 'PORTRAIT',
    cameraRequirement: 'NONE' as any,
    supportedMotions: [],
    levels: [level],
    assets: {
      background: pkg.assets?.background || '',
      character: '',
    },
  };
}
