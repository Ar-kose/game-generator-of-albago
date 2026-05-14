import type { GameDefinitionDto, GameLevelDto } from '@/lib/mobile-types';

const TEMPLATE_MAP: Record<string, string> = {
  WHACK_A_MOLE: 'WHACK_A_MOLE',
  TARGET_HIT: 'TARGET_HIT',
  POSE_CONTACT_TARGETS: 'POSE_CONTACT_TARGETS',
  CATCH_FALLING: 'CATCH_FALLING',
};

export function targetHitToMobileDto(pkg: any): GameDefinitionDto {
  const slug = pkg.game?.slug || 'target-hit';
  const template = pkg.runtimeTarget?.template || 'TARGET_HIT';
  const spawn = pkg.rules?.spawn || {};

  const level: GameLevelDto = {
    levelId: `${slug}-l1`,
    durationSec: pkg.game?.durationSec || 60,
    targetScore: 100,
    difficulty: pkg.game?.difficulty || 'EASY',
    motionRules: [],
    interactionRules: [
      {
        input: 'MOTION_EVENT' as const,
        motion: 'LEFT_HAND_HIT' as const,
        action: 'HIT_TARGET',
        points: pkg.scoring?.baseCorrect || 10,
      },
      {
        input: 'MOTION_EVENT' as const,
        motion: 'RIGHT_HAND_HIT' as const,
        action: 'HIT_TARGET',
        points: pkg.scoring?.baseCorrect || 10,
      },
    ],
    rewardRules: [],
    tasks: [],
    programSteps: [],
    config: {
      spawnMode: spawn.spawnMode || 'RANDOM',
      intervalMs: spawn.intervalMs || 1500,
      visibleMs: spawn.visibleMs || 2000,
      maxActiveTargets: spawn.maxActiveTargets || 2,
    },
    sceneConfig: {
      objects: (pkg.rules?.targets || []).map((t: any) => ({
        targetId: t.targetId,
        label: t.label,
        x: t.x,
        y: t.y,
        radius: t.radius,
        hitBy: t.hitBy,
        points: t.points,
      })),
    },
  };

  return {
    id: '',
    gameKey: slug,
    version: 1,
    template: (TEMPLATE_MAP[template] || 'TARGET_HIT') as any,
    title: pkg.game?.title || 'Target Hit',
    description: pkg.game?.description || '',
    minAppVersion: '0.2.0',
    category: pkg.game?.category || 'FUN',
    tags: [],
    orientation: pkg.game?.orientation || 'LANDSCAPE',
    cameraRequirement: 'UPPER_BODY',
    supportedMotions: ['LEFT_HAND_HIT', 'RIGHT_HAND_HIT'],
    levels: [level],
    assets: {
      background: pkg.assets?.background || '',
      character: '',
    },
  };
}
