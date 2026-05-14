import { registerRecipe } from '../registry';
import type { RecipePlugin } from '../types';
import { createHoldChallengeState, holdChallengeTick } from './simulator';
import { POSE_HOLD_EXAMPLE, POSE_HOLD_RULES } from './agent-prompt';
import { validateHoldChallenge } from './validator';
import { holdChallengeToMobileDto } from './mobile-format';
import HoldChallengeOverlay from './overlay';

const plugin: RecipePlugin = {
  kind: 'HOLD_CHALLENGE',
  displayName: 'Plank Challenge / Durus Tutma',
  description: 'Belirtilen sure boyunca plank veya denge pozisyonunu koru.',
  templates: ['POSE_HOLD'],
  supportedMotions: ['PLANK_HOLD', 'BALANCE', 'POSE_STABLE', 'BAD_FORM', 'USER_OUT_OF_FRAME'],
  cameraRequirement: 'FULL_BODY',
  defaultOrientation: 'PORTRAIT',

  getAgentExample: () => POSE_HOLD_EXAMPLE,
  getAgentRules: () => POSE_HOLD_RULES,
  fillDefaults: (pkg: any) => {
    if (!pkg.rules) pkg.rules = {};
    if (!pkg.rules.hold) pkg.rules.hold = {};
    if (!pkg.rules.hold.poseType) pkg.rules.hold.poseType = 'PLANK';
    if (!pkg.rules.hold.targetHoldSec) pkg.rules.hold.targetHoldSec = 30;
    if (!pkg.rules.hold.graceMs) pkg.rules.hold.graceMs = 500;
    if (!pkg.rules.hold.minConfidence) pkg.rules.hold.minConfidence = 0.6;
  },

  validate: validateHoldChallenge,

  createSimState: createHoldChallengeState,
  tick: holdChallengeTick,

  OverlayComponent: HoldChallengeOverlay,
  getOverlayProps: (state, pkg) => ({
    hold: pkg?.rules?.hold,
    holdPhase: (state as any).holdPhase,
    holdTimer: (state as any).totalHoldMs,
    phase: state.phase,
  }),

  toMobileFormat: holdChallengeToMobileDto,
};

registerRecipe(plugin);
