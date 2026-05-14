import type {
  GameDefinitionDto,
  GameLevelDto,
  GameTemplate,
  GameCategory,
  GameOrientation,
} from '@/lib/mobile-types';

export function memoryMatchToMobileDto(pkg: any): GameDefinitionDto {
  const slug = pkg.game?.slug || 'memory-match';
  const template = (pkg.game?.template || 'MEMORY_MATCH') as GameTemplate;
  const pairs = pkg.rules?.pairs || [];
  const cards = pkg.rules?.cards || [];
  const isFlashcard = template === 'FLASHCARD';
  const itemCount = isFlashcard ? cards.length : pairs.length;

  const level: GameLevelDto = {
    levelId: `${slug}-l1`,
    durationSec: pkg.game?.durationSec || 60,
    targetScore: itemCount * 10 || 50,
    difficulty: pkg.game?.difficulty || 'EASY',
    motionRules: [],
    interactionRules: [
      {
        input: 'MOTION_EVENT',
        action: 'FLIP_CARD',
      },
    ],
    rewardRules: [],
    tasks: [],
    programSteps: [],
    config: {
      pairs,
      cards,
      autoFlipMs: 3000,
    },
    sceneConfig: {},
  };

  return {
    id: '',
    gameKey: slug,
    version: 1,
    template,
    title: pkg.game?.title || 'Memory Match',
    description: pkg.game?.description || '',
    minAppVersion: '0.2.0',
    category: (pkg.game?.category || 'EDUCATION') as GameCategory,
    tags: [],
    orientation: (pkg.game?.orientation || 'PORTRAIT') as GameOrientation,
    cameraRequirement: 'NONE' as any,
    supportedMotions: [],
    levels: [level],
    assets: {
      background: pkg.assets?.background || '',
      character: '',
    },
  };
}
