import { registerRecipe } from '../registry';
import type { RecipePlugin } from '../types';
import { createFruitSlashState, fruitSlashTick } from './simulator';
import { FRUIT_SLASH_EXAMPLE, FRUIT_SLASH_RULES } from './agent-prompt';
import { validateFruitSlash } from './validator';
import { fruitSlashToMobileDto } from './mobile-format';
import FruitSlashOverlay from './overlay';

const plugin: RecipePlugin = {
  kind: 'FRUIT_SLASH',
  displayName: 'Meyve Kesme / Arcade Toplama',
  description: 'Ekrandaki hedefleri hareketlerle topla, bombalardan kaç.',
  templates: ['FRUIT_SLASH'],
  supportedMotions: ['JUMPING_JACK', 'SQUAT', 'LEFT_HAND_HIT', 'RIGHT_HAND_HIT', 'BAD_FORM', 'USER_OUT_OF_FRAME'],
  cameraRequirement: 'HAND_TARGET',
  defaultOrientation: 'LANDSCAPE',

  getAgentExample: () => FRUIT_SLASH_EXAMPLE,
  getAgentRules: () => FRUIT_SLASH_RULES,
  fillDefaults: (pkg: any) => {
    if (!pkg.rules) pkg.rules = {};
    if (!pkg.rules.spawn) pkg.rules.spawn = { targetEveryMs: 1400, maxTargetsOnScreen: 3, bonusEveryMs: 7000 };
    if (!Array.isArray(pkg.rules.motionBindings) || pkg.rules.motionBindings.length === 0) {
      pkg.rules.motionBindings = [
        { motion: 'JUMPING_JACK', action: 'SLASH_TARGET' },
        { motion: 'SQUAT', action: 'HIT_BONUS' },
        { motion: 'BAD_FORM', action: 'PENALTY' },
      ];
    }
  },

  validate: validateFruitSlash,

  createSimState: createFruitSlashState,
  tick: fruitSlashTick,

  OverlayComponent: FruitSlashOverlay,
  getOverlayProps: (state) => ({
    targets: (state as any).activeTargets || [],
    phase: state.phase,
  }),

  toMobileFormat: fruitSlashToMobileDto,
};

registerRecipe(plugin);
