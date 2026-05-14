import type { GameDefinitionDto, GameLevelDto } from '@/lib/mobile-types';

export function commandReactionToMobileDto(pkg: any): GameDefinitionDto {
  const slug = pkg.game?.slug || 'command-reaction';
  const commands: Array<{ prompt: string; expectedMotion: string; successScore: number; failPenalty: number }> =
    pkg.rules?.commands || [];

  const level: GameLevelDto = {
    levelId: `${slug}-l1`,
    durationSec: pkg.game?.durationSec || 60,
    targetScore: 100,
    difficulty: pkg.game?.difficulty || 'EASY',
    motionRules: commands.map((c) => ({
      motion: c.expectedMotion as any,
      event: 'REP_COUNTED' as const,
      points: c.successScore || 10,
      cooldownMs: 500,
    })),
    interactionRules: commands.map((c) => ({
      input: 'MOTION_EVENT' as const,
      motion: c.expectedMotion as any,
      action: 'SCORE',
      points: c.successScore || 10,
    })),
    rewardRules: [],
    tasks: [],
    programSteps: [],
    config: {
      spawnRateMs: pkg.rules?.commandEveryMs || 3000,
    },
    sceneConfig: {
      objects: commands.map((c, i) => ({
        label: c.prompt,
        assetKey: `cmd-${i}`,
        points: c.successScore || 10,
        requiredMotion: c.expectedMotion,
      })),
    },
  };

  return {
    id: '',
    gameKey: slug,
    version: 1,
    template: 'SCENE_PLAY',
    title: pkg.game?.title || 'Command Reaction',
    description: pkg.game?.description || '',
    minAppVersion: '0.2.0',
    category: pkg.game?.category || 'FUN',
    tags: [],
    orientation: pkg.game?.orientation || 'PORTRAIT',
    cameraRequirement: 'FULL_BODY',
    supportedMotions: pkg.validation?.requiredMotions || ['SQUAT', 'JUMPING_JACK'],
    levels: [level],
    assets: {
      background: pkg.assets?.background || '',
      character: '',
    },
  };
}
