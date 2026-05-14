import { registerRecipe } from '../registry';
import type { RecipePlugin } from '../types';
import { createRunnerDodgeState, runnerDodgeTick } from './simulator';
import { RUNNER_DODGE_EXAMPLE, RUNNER_DODGE_RULES } from './agent-prompt';
import { validateRunnerDodge } from './validator';
import { runnerDodgeToMobileDto } from './mobile-format';
import DodgeRunOverlay from './overlay';

const plugin: RecipePlugin = {
  kind: 'RUNNER_DODGE',
  displayName: 'Engel Kaçış / Runner Dodge',
  description: 'Engellerden kaçarak koş, ne kadar uzağa gidebileceğini gör.',
  templates: ['DODGE_RUN', 'AVOID_OBSTACLE'],
  supportedMotions: ['SQUAT', 'JUMPING_JACK', 'JUMP_ROPE', 'BAD_FORM', 'USER_OUT_OF_FRAME'],
  cameraRequirement: 'FULL_BODY',
  defaultOrientation: 'LANDSCAPE',

  getAgentExample: () => RUNNER_DODGE_EXAMPLE,
  getAgentRules: () => RUNNER_DODGE_RULES,
  fillDefaults: (pkg: any) => {
    if (!pkg.rules) pkg.rules = {};
    if (!Array.isArray(pkg.rules.motionBindings) || pkg.rules.motionBindings.length === 0) {
      pkg.rules.motionBindings = [
        { motion: 'SQUAT', action: 'DODGE_LOW' },
        { motion: 'JUMPING_JACK', action: 'DODGE_WIDE' },
        { motion: 'BAD_FORM', action: 'PENALTY' },
      ];
    }
    if (typeof pkg.rules.lanes !== 'number') pkg.rules.lanes = 3;
    if (typeof pkg.rules.obstacleEveryMs !== 'number') pkg.rules.obstacleEveryMs = 1500;
  },

  validate: validateRunnerDodge,

  createSimState: createRunnerDodgeState,
  tick: runnerDodgeTick,

  OverlayComponent: DodgeRunOverlay,
  getOverlayProps: (state, pkg) => ({
    targets: (state as any).activeTargets || [],
    lanes: pkg.rules?.lanes || 3,
    phase: state.phase,
  }),

  toMobileFormat: runnerDodgeToMobileDto,
};

registerRecipe(plugin);
