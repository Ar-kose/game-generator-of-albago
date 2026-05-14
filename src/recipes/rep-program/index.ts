import { registerRecipe } from '../registry';
import type { RecipePlugin } from '../types';
import { createRepProgramState, repProgramTick } from './simulator';
import { FIT_CHALLENGE_EXAMPLE, FIT_CHALLENGE_RULES } from './agent-prompt';
import { validateRepProgram } from './validator';
import { repProgramToMobileDto } from './mobile-format';
import FitChallengeOverlay from './overlay';

const plugin: RecipePlugin = {
  kind: 'REP_PROGRAM',
  displayName: 'Tekrar Programı / Egzersiz Rutini',
  description: 'Adım adım egzersiz rutini, tekrar sayma ve dinlenme araları.',
  templates: ['FIT_CHALLENGE', 'REP_COUNTER', 'INTERVAL_WORKOUT'],
  supportedMotions: ['SQUAT', 'JUMPING_JACK', 'JUMP_ROPE', 'PLANK_HOLD', 'BAD_FORM', 'USER_OUT_OF_FRAME'],
  cameraRequirement: 'FULL_BODY',
  defaultOrientation: 'PORTRAIT',

  getAgentExample: () => FIT_CHALLENGE_EXAMPLE,
  getAgentRules: () => FIT_CHALLENGE_RULES,
  fillDefaults: (pkg: any) => {
    if (!pkg.rules) pkg.rules = {};
    if (!Array.isArray(pkg.rules.steps) || pkg.rules.steps.length === 0) {
      pkg.rules.steps = [
        { title: 'Squat', motion: 'SQUAT', durationSec: 20, targetReps: 15 },
        { title: 'Jumping Jack', motion: 'JUMPING_JACK', durationSec: 20, targetReps: 15 },
      ];
    }
    if (typeof pkg.rules.restSec !== 'number') {
      pkg.rules.restSec = 5;
    }
  },

  validate: validateRepProgram,

  createSimState: createRepProgramState,
  tick: repProgramTick,

  OverlayComponent: FitChallengeOverlay,
  getOverlayProps: (state, pkg) => ({
    steps: pkg?.rules?.steps || [],
    currentStepIndex: state.currentStepIndex ?? 0,
    phaseElapsedMs: state.phaseElapsedMs ?? 0,
    phase: state.phase ?? 'IDLE',
    lastEvent: state.lastEvent ?? '',
  }),

  toMobileFormat: repProgramToMobileDto,
};

registerRecipe(plugin);
