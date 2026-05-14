import { registerRecipe } from '../registry';
import type { RecipePlugin } from '../types';
import { createCommandReactionState, commandReactionTick } from './simulator';
import { SCENE_PLAY_EXAMPLE, SCENE_PLAY_RULES } from './agent-prompt';
import { validateCommandReaction } from './validator';
import { commandReactionToMobileDto } from './mobile-format';
import CommandReactionOverlay from './overlay';

const plugin: RecipePlugin = {
  kind: 'COMMAND_REACTION',
  displayName: 'Komut Tepki / Command Reaction',
  description: 'Ekrandaki komutlara doğru hareketle tepki ver, puan topla.',
  templates: ['SCENE_PLAY', 'REACTION'],
  supportedMotions: ['SQUAT', 'JUMPING_JACK', 'BAD_FORM', 'USER_OUT_OF_FRAME'],
  cameraRequirement: 'FULL_BODY',
  defaultOrientation: 'PORTRAIT',

  getAgentExample: () => SCENE_PLAY_EXAMPLE,
  getAgentRules: () => SCENE_PLAY_RULES,
  fillDefaults: (pkg: any) => {
    if (!pkg.rules) pkg.rules = {};
    if (!Array.isArray(pkg.rules.commands) || pkg.rules.commands.length === 0) {
      pkg.rules.commands = [
        { prompt: 'A', expectedMotion: 'SQUAT', successScore: 10, failPenalty: -5 },
        { prompt: 'B', expectedMotion: 'JUMPING_JACK', successScore: 10, failPenalty: -5 },
      ];
    }
    if (typeof pkg.rules.commandEveryMs !== 'number') {
      pkg.rules.commandEveryMs = 3000;
    }
  },

  validate: validateCommandReaction,

  createSimState: createCommandReactionState,
  tick: commandReactionTick,

  OverlayComponent: CommandReactionOverlay,
  getOverlayProps: (state, pkg) => ({
    commands: (pkg as any).rules?.commands,
    currentCommandIndex: (state as any).currentCommandIndex,
    phase: state.phase,
  }),

  toMobileFormat: commandReactionToMobileDto,
};

registerRecipe(plugin);
