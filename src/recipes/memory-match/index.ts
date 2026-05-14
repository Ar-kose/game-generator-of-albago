import { registerRecipe } from '../registry';
import type { RecipePlugin } from '../types';
import { createMemoryMatchState, memoryMatchTick } from './simulator';
import { MEMORY_MATCH_EXAMPLE, MEMORY_MATCH_RULES } from './agent-prompt';
import { validateMemoryMatch } from './validator';
import { memoryMatchToMobileDto } from './mobile-format';
import MemoryMatchOverlay from './overlay';

const plugin: RecipePlugin = {
  kind: 'MEMORY_MATCH',
  displayName: 'Hafıza Eşleştirme / Flashcard',
  description: 'Kartları eşleştir veya flashcard ile öğren.',
  templates: ['FLASHCARD', 'MEMORY_MATCH', 'MATCH_PAIRS'],
  supportedMotions: [],
  cameraRequirement: 'NONE',
  defaultOrientation: 'PORTRAIT',

  getAgentExample: () => MEMORY_MATCH_EXAMPLE,
  getAgentRules: () => MEMORY_MATCH_RULES,

  fillDefaults: (pkg: any) => {
    if (!pkg.rules) pkg.rules = {};
    if (!Array.isArray(pkg.rules.pairs) || pkg.rules.pairs.length === 0) {
      pkg.rules.pairs = [
        { pairId: 'p1', left: { text: 'Türkiye' }, right: { text: 'Ankara' } },
        { pairId: 'p2', left: { text: 'Fransa' }, right: { text: 'Paris' } },
        { pairId: 'p3', left: { text: 'Almanya' }, right: { text: 'Berlin' } },
      ];
    }
  },

  validate: validateMemoryMatch,

  createSimState: createMemoryMatchState,
  tick: memoryMatchTick,

  OverlayComponent: MemoryMatchOverlay,
  getOverlayProps: (state, pkg) => ({
    pairs: pkg?.rules?.pairs,
    cards: pkg?.rules?.cards,
    currentIndex: state.currentIndex,
    flipped: state.flipped,
    matched: state.matched,
    totalCards: state.totalPairs,
    mode: state.mode,
    phase: state.phase,
  }),

  toMobileFormat: memoryMatchToMobileDto,
};

registerRecipe(plugin);
