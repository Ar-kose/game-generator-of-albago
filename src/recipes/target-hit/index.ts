import { registerRecipe } from '../registry';
import type { RecipePlugin } from '../types';
import { createTargetHitState, targetHitTick } from './simulator';
import { WHACK_A_MOLE_EXAMPLE, WHACK_A_MOLE_RULES } from './agent-prompt';
import { validateTargetHit } from './validator';
import { targetHitToMobileDto } from './mobile-format';
import TargetHitOverlay from './overlay';

const plugin: RecipePlugin = {
  kind: 'TARGET_HIT',
  displayName: 'Hedefe Vur / Arcade Hedef',
  description: 'Ekrandaki hedefleri hareketlerle vur, puan topla.',
  templates: ['WHACK_A_MOLE', 'TARGET_HIT', 'POSE_CONTACT_TARGETS', 'CATCH_FALLING'],
  supportedMotions: ['LEFT_HAND_HIT', 'RIGHT_HAND_HIT', 'SQUAT', 'JUMPING_JACK', 'BAD_FORM', 'USER_OUT_OF_FRAME'],
  cameraRequirement: 'UPPER_BODY',
  defaultOrientation: 'LANDSCAPE',

  getAgentExample: () => WHACK_A_MOLE_EXAMPLE,
  getAgentRules: () => WHACK_A_MOLE_RULES,
  fillDefaults: (pkg: any) => {
    if (!pkg.rules) pkg.rules = {};
    if (!Array.isArray(pkg.rules.targets) || pkg.rules.targets.length === 0) {
      pkg.rules.targets = [
        { targetId: 'left', label: 'Sol', x: 0.2, y: 0.78, radius: 0.1, hitBy: ['LEFT_WRIST', 'RIGHT_WRIST'], points: 10 },
        { targetId: 'center', label: 'Orta', x: 0.5, y: 0.78, radius: 0.1, hitBy: ['LEFT_WRIST', 'RIGHT_WRIST'], points: 10 },
        { targetId: 'right', label: 'Sağ', x: 0.8, y: 0.78, radius: 0.1, hitBy: ['LEFT_WRIST', 'RIGHT_WRIST'], points: 10 },
      ];
    }
    if (!pkg.rules.spawn) {
      pkg.rules.spawn = { spawnMode: 'RANDOM', intervalMs: 1500, visibleMs: 2000, maxActiveTargets: 2 };
    }
  },

  validate: validateTargetHit,

  createSimState: createTargetHitState,
  tick: targetHitTick,

  OverlayComponent: TargetHitOverlay,
  getOverlayProps: (state) => ({
    targets: (state as any).activeTargets || [],
    phase: state.phase,
  }),

  toMobileFormat: targetHitToMobileDto,
};

registerRecipe(plugin);
