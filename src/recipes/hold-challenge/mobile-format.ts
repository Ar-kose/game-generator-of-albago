import type { GameDefinitionDto, GameLevelDto } from '@/lib/mobile-types';

export function holdChallengeToMobileDto(pkg: any): GameDefinitionDto {
  const slug = pkg.game?.slug || 'hold-challenge';
  const hold = pkg.rules?.hold || {};

  const level: GameLevelDto = {
    levelId: `${slug}-l1`,
    durationSec: pkg.game?.durationSec || 35,
    targetScore: 100,
    difficulty: pkg.game?.difficulty || 'MEDIUM',
    motionRules: [],
    interactionRules: [],
    rewardRules: [],
    tasks: [],
    programSteps: [],
    config: {
      poseType: hold.poseType || 'PLANK',
      targetHoldSec: hold.targetHoldSec || 30,
      graceMs: hold.graceMs || 500,
      minConfidence: hold.minConfidence || 0.6,
    },
    sceneConfig: {},
  };

  return {
    id: '',
    gameKey: slug,
    version: 1,
    template: 'POSE_HOLD',
    title: pkg.game?.title || 'Hold Challenge',
    description: pkg.game?.description || '',
    minAppVersion: '0.2.0',
    category: pkg.game?.category || 'SPORT',
    tags: [],
    orientation: pkg.game?.orientation || 'PORTRAIT',
    cameraRequirement: 'FULL_BODY',
    supportedMotions: ['PLANK_HOLD'],
    levels: [level],
    assets: {
      background: pkg.assets?.background || '',
      character: '',
    },
  };
}
