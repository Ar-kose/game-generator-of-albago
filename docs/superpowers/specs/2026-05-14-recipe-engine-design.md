# Recipe Engine — Scalable Game Template Architecture

**Date:** 2026-05-14
**Status:** Approved
**Context:** AlbaPa AI Game Builder — eliminates hardcoded template if-else chains across 6+ core files by introducing a recipe plugin system aligned with AlbaGo mobile runtime.

---

## Problem

Adding a new game template touches at minimum 6 files:
- `types.ts` — new types/interfaces
- `game-simulator.ts` — if-else in tick, processMotion, spawn
- `agent.ts` — JSON example copy-paste, fillDefaults if-block
- `validator.ts` — template-specific checks
- `TestPanel.tsx` — import overlay + conditional render block
- New overlay component

With 26 mobile templates (and growing), this does not scale. The current 4-template codebase already shows strain: `tickSimulation` is 200+ lines of template dispatch, `SimState` carries template-specific fields for all templates, and the agent system prompt is bloated with copy-pasted examples.

---

## Type Definitions

```ts
type RecipeKind =
  | 'FRUIT_SLASH' | 'RUNNER_DODGE' | 'COMMAND_REACTION'
  | 'REP_PROGRAM' | 'HOLD_CHALLENGE' | 'TARGET_HIT'
  | 'QUIZ' | 'MEMORY_MATCH' | 'MOTION_SEQUENCE' | 'PROGRAM_FLOW';
```

Camera `'NONE'` (quiz, memory games) is kept in builder types. When converting to mobile format, `'NONE'` omits the cameraRequirement field rather than sending an invalid value.

---

## Solution

**Recipe Plugin Architecture** — each game recipe is a self-contained module that registers itself. Core files dispatch through the registry and never need to know about individual templates.

### Key Insight

Mobile AlbaGo runtime defines 26 templates that derive from ~10 recipe kinds. Templates are parameterized recipes. By modeling recipes (not individual templates), the builder aligns 1:1 with mobile runtime capabilities.

---

## Recipe Plugin Interface

```ts
interface RecipePlugin {
  kind: RecipeKind;
  displayName: string;
  description: string;

  // Which templates use this recipe
  templates: GameTemplate[];
  supportedMotions: MotionType[];
  cameraRequirement: CameraRequirement;
  defaultOrientation: GameOrientation;

  // Agent prompt generation
  getAgentExample(): string;
  getAgentRules(): string;
  fillDefaults(pkg: any): void;

  // Validation
  validate(pkg: any): ChecklistItem[];

  // Simulation
  createSimState(): Record<string, any>;
  tick(state: SimState, pkg: any, motion: MotionResult, deltaMs: number): void;

  // UI
  OverlayComponent: React.ComponentType<any> | null;
  getOverlayProps(state: SimState, pkg: any): Record<string, any>;

  // Mobile format export
  toMobileFormat(pkg: any): GameDefinitionDto;
}
```

---

## Recipe → Template Mapping

| Recipe | Kind | Templates | Camera |
|--------|------|-----------|--------|
| Fruit Slash | FRUIT_SLASH | FRUIT_SLASH | HAND_TARGET |
| Runner Dodge | RUNNER_DODGE | DODGE_RUN, AVOID_OBSTACLE | FULL_BODY |
| Command Reaction | COMMAND_REACTION | SCENE_PLAY, REACTION | FULL_BODY |
| Rep Program | REP_PROGRAM | FIT_CHALLENGE, REP_COUNTER, INTERVAL_WORKOUT | FULL_BODY |
| Hold Challenge | HOLD_CHALLENGE | POSE_HOLD | FULL_BODY |
| Target Hit | TARGET_HIT | WHACK_A_MOLE, TARGET_HIT, POSE_CONTACT_TARGETS, CATCH_FALLING | UPPER_BODY |
| Quiz | QUIZ | QUIZ, TRUE_FALSE | NONE |
| Memory Match | MEMORY_MATCH | FLASHCARD, MEMORY_MATCH, MATCH_PAIRS | NONE |
| Motion Sequence | MOTION_SEQUENCE | MOTION_SEQUENCE, RHYTHM_MOTION | FULL_BODY |
| Program Flow | PROGRAM_FLOW | PROGRAM_FLOW, HYBRID_SCENE, ENDLESS_RUNNER, CAMERA_ARCADE_OVERLAY, COLLECT_ITEMS | FULL_BODY |

---

## Directory Structure (Final)

```
src/
  recipes/
    registry.ts              # Map<RecipeKind, RecipePlugin> + register/get
    types.ts                 # RecipePlugin, RecipeKind

    fruit-slash/index.ts     # registerRecipe({...})
    fruit-slash/simulator.ts # fruitSlashTick, createFruitSlashState
    fruit-slash/overlay.tsx  # FruitSlashOverlay component
    fruit-slash/agent-prompt.ts # Example JSON + rules
    fruit-slash/validator.ts # Template-specific checks
    fruit-slash/mobile-format.ts # → GameDefinitionDto

    runner-dodge/index.ts, simulator.ts, overlay.tsx, ...
    command-reaction/...
    rep-program/...
    hold-challenge/...
    target-hit/...
    quiz/...
    memory-match/...
    motion-sequence/...
    program-flow/...

  lib/
    mobile-types.ts          # GameDefinitionDto, GameLevelDto, etc. (synced from AlbaGo)
    simulator-engine.ts      # Shared: phase machine, countdown, duration timer
    agent-prompt-builder.ts  # Assembles system prompt from all registered recipes
    types.ts                 # Core types: AlbaGoGamePackage, BaseSimState, ChatMessage

  components/
    TestPanel.tsx            # Generic — dispatches overlay via recipe registry
    MotionOverlay.tsx        # Unchanged
    ScoreDisplay.tsx         # Unchanged (uses base SimState fields)
```

---

## SimState — Base + Extensions

```ts
interface BaseSimState {
  phase: TestPhase;
  score: number;
  combo: number;
  maxCombo: number;
  countdownValue: number;
  phaseElapsedMs: number;
  bodyInFrame: boolean;
  summary: string | null;
  lastEvent: string;
}

type SimState = BaseSimState & Record<string, any>;
```

Each recipe's `createSimState()` returns its extension fields (e.g., `activeTargets`, `currentCommandIndex`). The recipe's `tick()` reads/writes those fields. Base phase logic (BODY_CHECK, COUNTDOWN, PLAYING→COMPLETE timer) stays in the shared engine.

---

## Simulator Engine (Shared)

```ts
// src/lib/simulator-engine.ts

export function tickSimulation(
  prev: SimState, motion: MotionResult, pkg: AlbaGoGamePackage, deltaMs: number
): SimState {
  const recipe = getRecipeByTemplate(pkg.game.template);
  if (!recipe) return prev;

  // Base phases — shared across all recipes
  let next = tickBasePhases(prev, pkg, deltaMs, motion);

  // Recipe-specific logic (only runs in PLAYING phase)
  if (next.phase === 'PLAYING') {
    next = recipe.tick(next, pkg, motion, deltaMs);
  }

  return next;
}
```

The 200-line template if-else chain collapses to a single dispatch call.

---

## TestPanel — Generic Overlay Render

```tsx
const recipe = pkg ? getRecipeByTemplate(pkg.game.template) : null;
const Overlay = recipe?.OverlayComponent;

// In JSX:
{testActive && isLoaded && Overlay && (
  <Overlay {...recipe.getOverlayProps(simState, pkg)} />
)}
```

No more per-template imports or conditional blocks. Adding a new template requires zero changes to TestPanel.

---

## Agent Prompt — Auto-Assembly

```ts
// src/lib/agent-prompt-builder.ts
export function buildSystemPrompt(): string {
  const recipes = getAllRecipes();
  const examples = recipes.map(r => r.getAgentExample()).join('\n\n');
  const rules = recipes.map(r => r.getAgentRules()).join('\n');
  const templateList = recipes.flatMap(r => r.templates).map(t => `- ${t}`).join('\n');

  return `
Sen AlbaGo mobil oyun platformu için deklaratif oyun paketi üreten bir AI agentsin.
Kullanıcının doğal dille anlattığı oyun fikrini JSON formatında bir oyun paketine dönüştür.

Desteklenen template'ler:
${templateList}

${rules}

Örnek paketler:
${examples}
`;
}
```

New recipe → prompt auto-updates. No manual copy-paste.

---

## Mobile Format Export

Each recipe's `toMobileFormat()` converts builder's `AlbaGoGamePackage` into mobile runtime's `GameDefinitionDto`:

```ts
interface GameLevelDto {
  levelId: string;
  durationSec: number;
  targetScore: number;
  difficulty: string;
  motionRules: MotionRuleDto[];
  interactionRules: InteractionRuleDto[];
  tasks: TaskRuleDto[];
  programSteps: ProgramStepDto[];
  config: Record<string, unknown>;
  sceneConfig: Record<string, unknown>;
}

interface GameDefinitionDto {
  gameKey: string;
  template: GameTemplate;
  title: string;
  description: string;
  category: GameCategory;
  orientation: GameOrientation;
  cameraRequirement: CameraRequirement;
  supportedMotions: MotionType[];
  levels: GameLevelDto[];
  assets: AssetDto;
  // ...
}
```

Builder keeps `AlbaGoGamePackage` as internal format. Mobile export produces `GameDefinitionDto` for runtime consumption.

---

## What Does NOT Change

- `useGameSession` hook — session/chat/package state management
- `useCamera` hook — camera stream handling
- `useMotionDetection` hook — TensorFlow.js MoveNet pose detection
- `motion-classifier.ts` — motion classification from keypoints
- `MotionOverlay.tsx` — skeleton rendering
- `ScoreDisplay.tsx` — score/combo HUD (uses base SimState only)
- `ChatPanel.tsx` — chat UI
- `PackagePanel.tsx` — package display
- `ValidationChecklist.tsx` — checklist UI
- `app/api/generate/route.ts` — API endpoint (minor: uses prompt builder)

## What Changes

- `types.ts` — SimState becomes BaseSimState + extension; add recipe types
- `game-simulator.ts` — if-else chain extracted into recipe modules + shared engine
- `agent.ts` — prompt assembly delegates to prompt builder; fillDefaults delegates to recipes
- `validator.ts` — template-specific checks delegate to recipes
- `TestPanel.tsx` — template conditionals replaced with recipe dispatch
- **New:** `src/recipes/` with 10 recipe folders
- **New:** `src/lib/simulator-engine.ts`
- **New:** `src/lib/agent-prompt-builder.ts`
- **New:** `src/lib/mobile-types.ts`
- **Delete:** 3 standalone overlay files (move into recipe folders)

---

## Migration Plan (3 Phases)

### Phase 1: Infrastructure (no behavior change)
1. Create `src/recipes/registry.ts`, `types.ts`
2. Create `src/lib/simulator-engine.ts` — extract base phase logic
3. Create `src/lib/agent-prompt-builder.ts`
4. Create `src/lib/mobile-types.ts` — copy from AlbaGo admin

### Phase 2: Extract existing 4 recipes
5. Create `fruit-slash/` recipe module (move logic from simulator + TestPanel)
6. Create `runner-dodge/` recipe module
7. Create `command-reaction/` recipe module
8. Create `rep-program/` recipe module
9. Refactor `game-simulator.ts` to use recipe dispatch
10. Refactor `TestPanel.tsx` to use recipe overlay dispatch
11. Refactor `agent.ts` to use prompt builder + recipe fillDefaults
12. Refactor `validator.ts` to delegate to recipes

### Phase 3: Add 6 new recipes
13. `target-hit/` — WHACK_A_MOLE, TARGET_HIT, POSE_CONTACT_TARGETS, CATCH_FALLING
14. `quiz/` — QUIZ, TRUE_FALSE
15. `memory-match/` — FLASHCARD, MEMORY_MATCH, MATCH_PAIRS
16. `hold-challenge/` — POSE_HOLD
17. `motion-sequence/` — MOTION_SEQUENCE, RHYTHM_MOTION
18. `program-flow/` — PROGRAM_FLOW, HYBRID_SCENE, ENDLESS_RUNNER, CAMERA_ARCADE_OVERLAY, COLLECT_ITEMS
