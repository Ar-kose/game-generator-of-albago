import type { GameDefinitionDto, GameLevelDto } from '@/lib/mobile-types';

export function fruitSlashToMobileDto(pkg: any): GameDefinitionDto {
  const slug = pkg.game?.slug || 'fruit-slash';
  const spawn = pkg.rules?.spawn || {};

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
      action: b.action === 'SLASH_TARGET' ? 'REMOVE_OBJECT' : b.action === 'HIT_BONUS' ? 'ADD_SCORE' : 'DECREASE_LIFE',
      points: b.action === 'PENALTY' ? (pkg.scoring?.badFormPenalty || -5) : (pkg.scoring?.baseCorrect || 10),
    })),
    rewardRules: [],
    tasks: [],
    programSteps: [],
    config: {
      spawnRateMs: spawn.targetEveryMs || 1400,
      maxActiveTargets: spawn.maxTargetsOnScreen || 3,
      bonusEveryMs: spawn.bonusEveryMs || 7000,
    },
    sceneConfig: {
      objects: (pkg.assets?.targets || []).map((t: any) => ({
        label: t.label,
        assetKey: t.key,
        points: t.role === 'BONUS_TARGET' ? 20 : t.role === 'PENALTY_TARGET' ? -10 : 10,
        requiredMotion: t.role === 'BONUS_TARGET' ? 'SQUAT' : 'JUMPING_JACK',
      })),
      defaultObjectLifeMs: 2600,
    },
  };

  return {
    id: '',
    gameKey: slug,
    version: 1,
    template: 'FRUIT_SLASH',
    title: pkg.game?.title || 'Fruit Slash',
    description: pkg.game?.description || '',
    minAppVersion: '0.2.0',
    category: pkg.game?.category || 'FUN',
    tags: [],
    orientation: pkg.game?.orientation || 'LANDSCAPE',
    cameraRequirement: 'HAND_TARGET',
    supportedMotions: pkg.validation?.requiredMotions || ['JUMPING_JACK', 'SQUAT'],
    levels: [level],
    assets: {
      background: pkg.assets?.background || '',
      character: '',
    },
  };
}
