import type { GameDefinitionDto, GameLevelDto } from '@/lib/mobile-types';

export function runnerDodgeToMobileDto(pkg: any): GameDefinitionDto {
  const slug = pkg.game?.slug || 'runner-dodge';

  const level: GameLevelDto = {
    levelId: `${slug}-l1`,
    durationSec: pkg.game?.durationSec || 60,
    targetScore: 100,
    difficulty: pkg.game?.difficulty || 'MEDIUM',
    motionRules: (pkg.rules?.motionBindings || []).map((b: any) => ({
      motion: b.motion,
      event: 'REP_COUNTED' as const,
      points: pkg.scoring?.baseCorrect || 10,
      cooldownMs: 500,
    })),
    interactionRules: (pkg.rules?.motionBindings || []).map((b: any) => ({
      input: 'MOTION_EVENT' as const,
      motion: b.motion,
      action: b.action === 'DODGE_LOW'
        ? 'DODGE_LOW'
        : b.action === 'DODGE_WIDE'
          ? 'DODGE_WIDE'
          : b.action === 'PENALTY'
            ? 'PENALTY'
            : 'NONE',
      points: b.action === 'PENALTY' ? (pkg.scoring?.badFormPenalty || -5) : (pkg.scoring?.baseCorrect || 10),
    })),
    rewardRules: [],
    tasks: [],
    programSteps: [],
    config: {
      obstacleSpawnMs: pkg.rules?.obstacleEveryMs || 1500,
      lanes: pkg.rules?.lanes || 3,
    },
    sceneConfig: {
      travelMs: pkg.scene?.travelMs || 30000,
    },
  };

  return {
    id: '',
    gameKey: slug,
    version: 1,
    template: 'DODGE_RUN',
    title: pkg.game?.title || 'Runner Dodge',
    description: pkg.game?.description || '',
    minAppVersion: '0.2.0',
    category: pkg.game?.category || 'FUN',
    tags: [],
    orientation: pkg.game?.orientation || 'LANDSCAPE',
    cameraRequirement: 'FULL_BODY',
    supportedMotions: pkg.validation?.requiredMotions || ['SQUAT', 'JUMPING_JACK'],
    levels: [level],
    assets: {
      background: pkg.assets?.background || '',
      character: '',
    },
  };
}
