import type { GameDefinitionDto, GameLevelDto, ProgramStepDto, TaskRuleDto } from '@/lib/mobile-types';

export function repProgramToMobileDto(pkg: any): GameDefinitionDto {
  const slug = pkg.game?.slug || 'rep-program';
  const steps: any[] = pkg.rules?.steps || [];

  const programSteps: ProgramStepDto[] = steps.map((step: any, i: number) => ({
    stepId: `${slug}-s${i + 1}`,
    type: step.targetReps > 0 ? 'MOTION_REPS' : 'REST',
    title: step.title || `Adım ${i + 1}`,
    motion: step.motion === 'STAND' ? undefined : step.motion,
    targetCount: step.targetReps > 0 ? step.targetReps : undefined,
    durationSec: step.durationSec || 10,
  }));

  const tasks: TaskRuleDto[] = steps
    .filter((s: any) => s.targetReps > 0)
    .map((step: any) => ({
      motion: step.motion,
      targetCount: step.targetReps,
      pointsPerRep: pkg.scoring?.baseCorrect || 10,
    }));

  const allMotions = steps.map((s: any) => s.motion).filter((m: string) => m && m !== 'STAND');
  const uniqueMotions = Array.from(new Set(allMotions));

  const level: GameLevelDto = {
    levelId: `${slug}-l1`,
    durationSec: steps.reduce((sum: number, s: any) => sum + (s.durationSec || 0), 0),
    targetScore: 100,
    difficulty: pkg.game?.difficulty || 'EASY',
    motionRules: uniqueMotions.map((motion: string) => ({
      motion: motion as any,
      event: 'REP_COUNTED' as const,
      points: pkg.scoring?.baseCorrect || 10,
      cooldownMs: 500,
    })),
    interactionRules: [],
    rewardRules: [],
    tasks,
    programSteps,
    config: {
      restSec: pkg.rules?.restSec || 5,
    },
    sceneConfig: {},
  };

  return {
    id: '',
    gameKey: slug,
    version: 1,
    template: 'FIT_CHALLENGE',
    title: pkg.game?.title || 'Rep Program',
    description: pkg.game?.description || '',
    minAppVersion: '0.2.0',
    category: pkg.game?.category || 'SPORT',
    tags: [],
    orientation: pkg.game?.orientation || 'PORTRAIT',
    cameraRequirement: 'FULL_BODY',
    supportedMotions: pkg.validation?.requiredMotions || uniqueMotions,
    levels: [level],
    assets: {
      background: pkg.assets?.background || '',
      character: '',
    },
  };
}
