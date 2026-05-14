# Recipe Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrate from hardcoded template if-else chains to a Recipe Plugin architecture, then add 6 new recipe types aligned with AlbaGo mobile runtime.

**Architecture:** Each game recipe is a self-contained folder implementing `RecipePlugin`. A central registry dispatches all operations. Core files (simulator, validator, agent, TestPanel) become thin dispatchers with zero template-specific code.

**Tech Stack:** Next.js 14, React 18, TypeScript 5, TensorFlow.js MoveNet, DeepSeek V4 Pro API

---

## File Structure

```
src/
  recipes/                         # NEW: Recipe plugin system
    registry.ts                    # Map<RecipeKind, RecipePlugin>
    types.ts                       # RecipePlugin, RecipeKind
    fruit-slash/                   # Existing → recipe
      index.ts                     # registerRecipe(...)
      simulator.ts                 # fruitSlashTick, createFruitSlashState
      overlay.tsx                  # FruitSlashOverlay (moved from components/)
      agent-prompt.ts              # Example JSON + rules
      validator.ts                 # Template-specific checks
      mobile-format.ts             # → GameDefinitionDto
    runner-dodge/                  # Existing → recipe
      index.ts, simulator.ts, overlay.tsx, agent-prompt.ts, validator.ts, mobile-format.ts
    command-reaction/              # Existing → recipe
      index.ts, simulator.ts, overlay.tsx, agent-prompt.ts, validator.ts, mobile-format.ts
    rep-program/                   # Existing → recipe
      index.ts, simulator.ts, overlay.tsx, agent-prompt.ts, validator.ts, mobile-format.ts
    target-hit/                    # NEW
      index.ts, simulator.ts, overlay.tsx, agent-prompt.ts, validator.ts, mobile-format.ts
    quiz/                          # NEW
      index.ts, simulator.ts, overlay.tsx, agent-prompt.ts, validator.ts, mobile-format.ts
    memory-match/                  # NEW
      index.ts, simulator.ts, overlay.tsx, agent-prompt.ts, validator.ts, mobile-format.ts
    hold-challenge/                # NEW
      index.ts, simulator.ts, overlay.tsx, agent-prompt.ts, validator.ts, mobile-format.ts
    motion-sequence/               # NEW
      index.ts, simulator.ts, overlay.tsx, agent-prompt.ts, validator.ts, mobile-format.ts
    program-flow/                  # NEW
      index.ts, simulator.ts, overlay.tsx, agent-prompt.ts, validator.ts, mobile-format.ts

  lib/
    mobile-types.ts                # NEW: GameDefinitionDto, GameLevelDto, etc.
    simulator-engine.ts            # NEW: shared phase machine + dispatch
    agent-prompt-builder.ts        # NEW: assemble prompt from recipes
    types.ts                       # MODIFY: SimState → BaseSimState; add RecipeKind, CameraRequirement='NONE'
    game-simulator.ts              # MODIFY: thin dispatch wrapper
    agent.ts                       # MODIFY: delegate to prompt builder + recipes
    validator.ts                   # MODIFY: delegate template checks to recipes
    motion-classifier.ts           # UNCHANGED
    templates.ts                   # MODIFY: add new template entries, add 'NONE' camera

  components/
    TestPanel.tsx                  # MODIFY: generic overlay dispatch
    FruitSlashOverlay.tsx          # DELETE: move into recipes/fruit-slash/
    DodgeRunOverlay.tsx            # DELETE: move into recipes/runner-dodge/
    FitChallengeOverlay.tsx        # DELETE: move into recipes/rep-program/
    MotionOverlay.tsx              # UNCHANGED
    ScoreDisplay.tsx               # UNCHANGED
    ChatPanel.tsx                  # UNCHANGED
    PackagePanel.tsx               # UNCHANGED
    ValidationChecklist.tsx        # UNCHANGED

  hooks/
    useGameSession.ts              # UNCHANGED
    useCamera.ts                   # UNCHANGED
    useMotionDetection.ts          # UNCHANGED
```

---

## Phase 1: Infrastructure

### Task 1: Create recipe types and registry

**Files:**
- Create: `src/recipes/types.ts`
- Create: `src/recipes/registry.ts`

- [ ] **Step 1: Write recipe types**

Create `src/recipes/types.ts`:

```ts
import type { ComponentType } from 'react';
import type { SimState } from '@/lib/game-simulator';
import type { MotionResult } from '@/lib/motion-classifier';
import type { ChecklistItem } from '@/lib/types';
import type { GameDefinitionDto } from '@/lib/mobile-types';

export type RecipeKind =
  | 'FRUIT_SLASH' | 'RUNNER_DODGE' | 'COMMAND_REACTION'
  | 'REP_PROGRAM' | 'HOLD_CHALLENGE' | 'TARGET_HIT'
  | 'QUIZ' | 'MEMORY_MATCH' | 'MOTION_SEQUENCE' | 'PROGRAM_FLOW';

export interface RecipePlugin {
  kind: RecipeKind;
  displayName: string;
  description: string;

  templates: string[];
  supportedMotions: string[];
  cameraRequirement: string;
  defaultOrientation: string;

  getAgentExample(): string;
  getAgentRules(): string;
  fillDefaults(pkg: any): void;

  validate(pkg: any): ChecklistItem[];

  createSimState(): Record<string, any>;
  tick(state: SimState, pkg: any, motion: MotionResult, deltaMs: number): SimState;

  OverlayComponent: ComponentType<any> | null;
  getOverlayProps(state: SimState, pkg: any): Record<string, any>;

  toMobileFormat(pkg: any): GameDefinitionDto;
}

export type RecipeRegistry = Map<RecipeKind, RecipePlugin>;
```

- [ ] **Step 2: Write registry**

Create `src/recipes/registry.ts`:

```ts
import type { RecipePlugin, RecipeKind } from './types';

const registry = new Map<RecipeKind, RecipePlugin>();

export function registerRecipe(plugin: RecipePlugin): void {
  if (registry.has(plugin.kind)) {
    console.warn(`Recipe "${plugin.kind}" is being overwritten`);
  }
  registry.set(plugin.kind, plugin);
}

export function getRecipe(kind: RecipeKind): RecipePlugin | undefined {
  return registry.get(kind);
}

export function getRecipeByTemplate(template: string): RecipePlugin | undefined {
  for (const recipe of registry.values()) {
    if (recipe.templates.includes(template)) return recipe;
  }
  return undefined;
}

export function getAllRecipes(): RecipePlugin[] {
  return [...registry.values()];
}
```

- [ ] **Step 3: Commit**

```bash
git add src/recipes/types.ts src/recipes/registry.ts
git commit -m "feat: add recipe plugin types and registry

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 2: Create mobile runtime types

**Files:**
- Create: `src/lib/mobile-types.ts`

- [ ] **Step 1: Write mobile types synced from AlbaGo admin**

Create `src/lib/mobile-types.ts`:

```ts
export type MotionType =
  | 'SQUAT' | 'JUMPING_JACK' | 'JUMP_ROPE'
  | 'PLANK_HOLD' | 'LEFT_HAND_HIT' | 'RIGHT_HAND_HIT'
  | 'BOTH_HANDS_UP' | 'BALANCE' | 'POSE_STABLE' | 'POSE_LOST';

export type GameTemplate =
  | 'FRUIT_SLASH' | 'DODGE_RUN' | 'FIT_CHALLENGE' | 'SCENE_PLAY'
  | 'TARGET_HIT' | 'ENDLESS_RUNNER'
  | 'WHACK_A_MOLE' | 'POSE_CONTACT_TARGETS' | 'CAMERA_ARCADE_OVERLAY'
  | 'RHYTHM_MOTION' | 'POSE_HOLD' | 'REP_COUNTER'
  | 'MOTION_SEQUENCE' | 'INTERVAL_WORKOUT'
  | 'QUIZ' | 'FLASHCARD' | 'MEMORY_MATCH' | 'TRUE_FALSE' | 'MATCH_PAIRS'
  | 'REACTION' | 'CATCH_FALLING' | 'AVOID_OBSTACLE' | 'COLLECT_ITEMS'
  | 'PROGRAM_FLOW' | 'HYBRID_SCENE';

export type CameraRequirement = 'FULL_BODY' | 'UPPER_BODY' | 'HAND_TARGET';
export type GameOrientation = 'PORTRAIT' | 'LANDSCAPE' | 'AUTO';
export type GameCategory = 'SPORT' | 'FUN' | 'EDUCATION';
export type ProgramStepType = 'MOTION_REPS' | 'HOLD_POSE' | 'REST' | 'INSTRUCTION' | 'PLAY_GAME';

export interface MotionRuleDto {
  motion: MotionType;
  event: 'REP_COUNTED' | 'BAD_FORM' | 'USER_OUT_OF_FRAME' | 'PAUSED' | 'RESUMED';
  points: number;
  cooldownMs: number;
}

export interface InteractionRuleDto {
  input: 'MOTION_EVENT' | 'POSE_CONTACT';
  event?: MotionRuleDto['event'];
  motion?: MotionType;
  targetObjectType?: string;
  keypoints?: string[];
  action: string;
  points?: number;
  cooldownMs?: number;
}

export interface TaskRuleDto {
  motion: MotionType;
  targetCount: number;
  pointsPerRep: number;
}

export interface ProgramStepDto {
  stepId: string;
  type: ProgramStepType;
  title: string;
  description?: string;
  motion?: MotionType;
  targetCount?: number;
  holdSec?: number;
  durationSec?: number;
  successMessage?: string;
}

export interface RewardRuleDto {
  rewardType: string;
  amount: number;
  minimumScore: number;
}

export interface GameLevelDto {
  levelId: string;
  durationSec: number;
  targetScore: number;
  difficulty: string;
  motionRules: MotionRuleDto[];
  rewardRules: RewardRuleDto[];
  config: Record<string, unknown>;
  sceneConfig: Record<string, unknown>;
  interactionRules: InteractionRuleDto[];
  tasks: TaskRuleDto[];
  programSteps: ProgramStepDto[];
}

export interface GameAssetDto {
  key: string;
  kind: 'IMAGE' | 'AUDIO';
  format: 'PNG' | 'WEBP' | 'SVG' | 'MP3';
  uri: string;
}

export interface AssetDto {
  cover?: string;
  background: string;
  character: string;
  soundtrack?: string;
  items?: GameAssetDto[];
}

export interface GameDefinitionDto {
  id: string;
  gameKey: string;
  version: number;
  template: GameTemplate;
  title: string;
  description: string;
  minAppVersion: string;
  category: GameCategory;
  tags: string[];
  orientation: GameOrientation;
  cameraRequirement: CameraRequirement;
  supportedMotions: MotionType[];
  levels: GameLevelDto[];
  assets: AssetDto;
}
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/mobile-types.ts
git commit -m "feat: add mobile runtime types synced from AlbaGo admin

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 3: Create simulator engine

**Files:**
- Create: `src/lib/simulator-engine.ts`
- Modify: `src/lib/types.ts:155-192` (SimState → BaseSimState)

- [ ] **Step 1: Update SimState to be BaseSimState + extensions**

In `src/lib/types.ts`, replace the `SimState` import and the `TestSession` interface with a `BaseSimState` that recipe-specific state extends:

Replace lines 155-192 — the entire `TestSession` interface and `SpawnedTarget`:

```ts
// ===== Test Session (base — recipes extend via Record<string, any>) =====
export interface BaseSimState {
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
```

Keep `SpawnedTarget` since fruit-slash and runner-dodge still use it, but remove it from the core SimState — it becomes recipe-specific.

- [ ] **Step 2: Write simulator engine**

Create `src/lib/simulator-engine.ts`:

```ts
import type { AlbaGoGamePackage, BaseSimState } from './types';
import type { SimState } from './game-simulator';
import type { MotionResult } from './motion-classifier';
import { getRecipeByTemplate } from '@/recipes/registry';

export function createSimState(): SimState {
  return {
    phase: 'IDLE',
    score: 0,
    combo: 0,
    maxCombo: 0,
    countdownValue: 0,
    phaseElapsedMs: 0,
    bodyInFrame: false,
    summary: null,
    lastEvent: '',
  };
}

export function tickBasePhases(
  prev: SimState,
  pkg: AlbaGoGamePackage,
  deltaMs: number,
  motionResult: MotionResult,
): SimState {
  const next = { ...prev };
  next.bodyInFrame = motionResult.motion !== 'USER_OUT_OF_FRAME';
  next.phaseElapsedMs = prev.phaseElapsedMs + deltaMs;

  switch (prev.phase) {
    case 'IDLE':
      if (next.bodyInFrame) {
        next.phase = 'BODY_CHECK';
        next.lastEvent = 'Vücut algılandı, sabit durun...';
      }
      break;

    case 'BODY_CHECK':
      if (!next.bodyInFrame) {
        next.phase = 'BODY_LOST';
        next.lastEvent = 'Vücut kadrajdan çıktı!';
      } else {
        // stable body for BODY_CHECK → COUNTDOWN
        const stableMs = (pkg.startGate?.stableBodyMs || 1200);
        if (next.phaseElapsedMs >= stableMs) {
          next.phase = 'COUNTDOWN';
          next.countdownValue = pkg.startGate?.countdownSec || 3;
          next.phaseElapsedMs = 0;
          next.lastEvent = 'Geri sayım başlıyor...';
        }
      }
      break;

    case 'COUNTDOWN': {
      const cdSec = pkg.startGate?.countdownSec || 3;
      const elapsed = next.phaseElapsedMs / 1000;
      next.countdownValue = Math.max(0, cdSec - elapsed);

      if (!next.bodyInFrame && pkg.startGate?.resetCountdownOnBodyLost) {
        next.phase = 'BODY_LOST';
        next.lastEvent = 'Vücut kadrajdan çıktı! Geri sayım sıfırlandı.';
        break;
      }

      if (next.countdownValue <= 0) {
        next.phase = 'PLAYING';
        next.phaseElapsedMs = 0;
        next.countdownValue = 0;
        next.lastEvent = 'OYUN BAŞLADI!';
      }
      break;
    }

    case 'BODY_LOST':
      if (next.bodyInFrame) {
        next.phase = 'BODY_CHECK';
        next.phaseElapsedMs = 0;
        next.lastEvent = 'Vücut tekrar algılandı.';
      }
      break;

    case 'PLAYING':
      if (!next.bodyInFrame) {
        next.lastEvent = 'Vücut kadrajdan çıktı!';
      }
      // Duration check handled in tickSimulation
      break;

    case 'COMPLETE':
      break;
  }

  return next;
}

export function tickSimulation(
  prev: SimState,
  motionResult: MotionResult,
  pkg: AlbaGoGamePackage,
  deltaMs: number,
): SimState {
  const recipe = getRecipeByTemplate(pkg.game.template);
  if (!recipe) return prev;

  // Base phase machine
  let next = tickBasePhases(prev, pkg, deltaMs, motionResult);

  // Recipe-specific tick (only during PLAYING)
  if (next.phase === 'PLAYING') {
    next = recipe.tick(next, pkg, motionResult, deltaMs);
  }

  // Duration check
  if (next.phase === 'PLAYING' && next.phaseElapsedMs >= pkg.game.durationSec * 1000) {
    next.phase = 'COMPLETE';
    next.summary = `Skor: ${next.score} | Maks Combo: x${next.maxCombo}`;
    next.lastEvent = 'Oyun tamamlandı!';
  }

  return next;
}
```

- [ ] **Step 3: Update imports in game-simulator.ts to re-export from engine**

Replace `src/lib/game-simulator.ts` with a thin re-export:

```ts
export { createSimState, tickSimulation } from './simulator-engine';
export type { BaseSimState } from './types';

// SimState = BaseSimState + recipe extensions
import type { BaseSimState } from './types';
export type SimState = BaseSimState & Record<string, any>;
```

Delete the old `SimState` interface, `createSimState`, `tickSimulation`, and all template-dispatch code from game-simulator.ts.

- [ ] **Step 4: Commit**

```bash
git add src/lib/simulator-engine.ts src/lib/game-simulator.ts src/lib/types.ts
git commit -m "refactor: extract base phase machine into simulator-engine

Moves phase logic (IDLE→BODY_CHECK→COUNTDOWN→PLAYING→COMPLETE) into a shared
engine. SimState becomes BaseSimState + Record<string,any> for recipe extensions.
game-simulator.ts is now a thin re-export.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 4: Create agent prompt builder

**Files:**
- Create: `src/lib/agent-prompt-builder.ts`

- [ ] **Step 1: Write prompt builder**

Create `src/lib/agent-prompt-builder.ts`:

```ts
import { getAllRecipes } from '@/recipes/registry';

let cachedPrompt: string | null = null;

export function clearPromptCache(): void {
  cachedPrompt = null;
}

export function buildSystemPrompt(): string {
  if (cachedPrompt) return cachedPrompt;

  const recipes = getAllRecipes();

  const allTemplates = recipes.flatMap(r => r.templates);
  const templateList = allTemplates.map(t => `- ${t}`).join('\n');

  const rules = recipes
    .map(r => r.getAgentRules())
    .filter(Boolean)
    .join('\n\n');

  const examples = recipes
    .map(r => r.getAgentExample())
    .filter(Boolean)
    .join('\n\n');

  cachedPrompt = `Sen AlbaGo mobil oyun platformu için deklaratif oyun paketi üreten bir AI agentsin.
Kullanıcının doğal dille anlattığı oyun fikrini, AlbaGo mobil runtime'ının çalıştırabileceği JSON formatında bir oyun paketine dönüştür.

# ÇIKTI FORMATI
Her zaman şu yapıda JSON üret (schemaVersion "1.0", packageType "ALBAGO_GAME_PACKAGE"):

{
  "schemaVersion": "1.0",
  "packageType": "ALBAGO_GAME_PACKAGE",
  "createdBy": "AI_GAME_BUILDER_AGENT",
  "createdAt": "<ISO8601>",
  "language": "tr",
  "runtimeTarget": { "minAppVersion": "0.2.0", "template": "<TEMPLATE>" },
  "game": {
    "title": "...", "slug": "...", "description": "...",
    "category": "FUN|SPORT|EDUCATION", "template": "<TEMPLATE>",
    "orientation": "PORTRAIT|LANDSCAPE|AUTO",
    "difficulty": "EASY|MEDIUM|HARD|CHALLENGE",
    "durationSec": <number>, "cameraRequirement": "FULL_BODY|UPPER_BODY|HAND_TARGET|NONE"
  },
  "assets": { "cover": "...", "background": "...", "targets": [...] },
  "startGate": {
    "requireCameraPermission": true, "requireBodyInFrame": true,
    "stableBodyMs": 1200, "countdownSec": 3, "resetCountdownOnBodyLost": true
  },
  "rules": { ... },
  "scoring": {
    "baseCorrect": 10, "comboBonus": 2, "wrongPenalty": -5,
    "badFormPenalty": -5, "outOfFramePenalty": 0, "maxCombo": 10
  },
  "validation": {
    "runtimeCompatible": true, "templateSupported": true,
    "requiredMotions": [...], "supportedMotions": [...],
    "unsupportedFeatures": [], "missingAssets": [], "warnings": []
  },
  "testPlan": {
    "webPreview": [...], "pcCamera": [...], "mobile": [...]
  }
}

# DESTEKLENEN TEMPLATELER
${templateList}

# TEMPLATE KURALLARI
${rules}

# ÖRNEK PAKETLER
${examples}

# ÖNEMLİ
- Kullanıcının tarif ettiği oyuna en uygun template'i SEÇ.
- validation, scoring, testPlan alanlarını BOŞ BIRAKMA.
- Her template'in kendi rules yapısı vardır. O template'e UYMAYAN alan ekleme.
- Komut/quiz tarzı oyunlarda cameraRequirement "NONE" olabilir.
- Hareketli oyunlarda cameraRequirement template'e göre "FULL_BODY", "UPPER_BODY" veya "HAND_TARGET" olmalı.`;

  return cachedPrompt;
}
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/agent-prompt-builder.ts
git commit -m "feat: add agent prompt builder that assembles from recipes

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

## Phase 2: Extract Existing 4 Recipes

### Task 5: Create fruit-slash recipe

**Files:**
- Create: `src/recipes/fruit-slash/index.ts`
- Create: `src/recipes/fruit-slash/simulator.ts`
- Create: `src/recipes/fruit-slash/overlay.tsx`
- Create: `src/recipes/fruit-slash/agent-prompt.ts`
- Create: `src/recipes/fruit-slash/validator.ts`
- Create: `src/recipes/fruit-slash/mobile-format.ts`

- [ ] **Step 1: Write fruit-slash agent prompt**

Create `src/recipes/fruit-slash/agent-prompt.ts`:

```ts
export const FRUIT_SLASH_EXAMPLE = `# FRUIT_SLASH (Meyve Kesme / Arcade Toplama):

{
  "runtimeTarget": { "minAppVersion": "0.2.0", "template": "FRUIT_SLASH" },
  "game": {
    "title": "Meyve Kesme", "slug": "meyve-kesme",
    "description": "Meyveleri hareketlerinle topla, bombalardan kaç.",
    "category": "FUN", "template": "FRUIT_SLASH", "orientation": "LANDSCAPE",
    "difficulty": "MEDIUM", "durationSec": 60, "cameraRequirement": "HAND_TARGET"
  },
  "assets": {
    "cover": "https://albago.tr/assets/covers/meyve-kesme.png",
    "background": "https://albago.tr/assets/backgrounds/game-bg.png",
    "targets": [
      { "key": "fruit", "label": "Meyve", "url": "https://albago.tr/assets/targets/fruit.png", "role": "PRIMARY_TARGET" },
      { "key": "bonus", "label": "Yıldız", "url": "https://albago.tr/assets/targets/bonus.png", "role": "BONUS_TARGET" },
      { "key": "bomb", "label": "Bomba", "url": "https://albago.tr/assets/targets/bomb.png", "role": "PENALTY_TARGET" }
    ]
  },
  "rules": {
    "spawn": { "targetEveryMs": 1400, "maxTargetsOnScreen": 3, "bonusEveryMs": 7000 },
    "motionBindings": [
      { "motion": "JUMPING_JACK", "action": "SLASH_TARGET" },
      { "motion": "SQUAT", "action": "HIT_BONUS" },
      { "motion": "BAD_FORM", "action": "PENALTY" }
    ]
  }
}`;

export const FRUIT_SLASH_RULES = `- FRUIT_SLASH: rules.spawn (targetEveryMs, maxTargetsOnScreen, bonusEveryMs) ve rules.motionBindings[] (motion→SLASH_TARGET/HIT_BONUS/PENALTY) ZORUNLU.
- assets.targets[] içinde en az PRIMARY_TARGET ve BONUS_TARGET rolünde hedef olmalı.`;
```

- [ ] **Step 2: Write fruit-slash validator**

Create `src/recipes/fruit-slash/validator.ts`:

```ts
import type { ChecklistItem } from '@/lib/types';

export function validateFruitSlash(pkg: any): ChecklistItem[] {
  const items: ChecklistItem[] = [];

  const hasBindings = Array.isArray(pkg.rules?.motionBindings) && pkg.rules.motionBindings.length > 0;
  items.push({
    key: 'fruit_motion_bindings',
    label: 'FRUIT_SLASH: rules.motionBindings dizisi var',
    passed: hasBindings,
  });

  const hasTargets = Array.isArray(pkg.assets?.targets) && pkg.assets.targets.length > 0;
  items.push({
    key: 'fruit_targets',
    label: 'FRUIT_SLASH: assets.targets dizisi var',
    passed: hasTargets,
  });

  const hasSpawn = !!(pkg.rules?.spawn);
  items.push({
    key: 'fruit_spawn',
    label: 'FRUIT_SLASH: rules.spawn tanımlı',
    passed: hasSpawn,
  });

  return items;
}
```

- [ ] **Step 3: Write fruit-slash mobile format converter**

Create `src/recipes/fruit-slash/mobile-format.ts`:

```ts
import type { GameDefinitionDto, GameLevelDto } from '@/lib/mobile-types';

export function fruitSlashToMobileDto(pkg: any): GameDefinitionDto {
  const slug = pkg.game?.slug || 'fruit-slash';
  const spawn = pkg.rules?.spawn || {};

  const level: GameLevelDto = {
    levelId: `${slug}-l1`,
    durationSec: pkg.game?.durationSec || 60,
    targetScore: 100,
    difficulty: pkg.game?.difficulty || 'MEDIUM',
    motionRules: (pkg.rules?.motionBindings || []).map((b: any) => ({
      motion: b.motion,
      event: 'REP_COUNTED' as const,
      points: pkg.scoring?.baseCorrect || 10,
      cooldownMs: 500,
    })),
    interactionRules: (pkg.rules?.motionBindings || []).map((b: any) => ({
      input: 'MOTION_EVENT' as const,
      motion: b.motion,
      action: b.action === 'SLASH_TARGET' ? 'REMOVE_OBJECT' : b.action === 'HIT_BONUS' ? 'ADD_SCORE' : 'DECREASE_LIFE',
      points: b.action === 'PENALTY' ? (pkg.scoring?.badFormPenalty || -5) : (pkg.scoring?.baseCorrect || 10),
    })),
    rewardRules: [],
    tasks: [],
    programSteps: [],
    config: {
      spawnRateMs: spawn.targetEveryMs || 1400,
      maxActiveTargets: spawn.maxTargetsOnScreen || 3,
      bonusEveryMs: spawn.bonusEveryMs || 7000,
    },
    sceneConfig: {
      objects: (pkg.assets?.targets || []).map((t: any) => ({
        label: t.label,
        assetKey: t.key,
        points: t.role === 'BONUS_TARGET' ? 20 : t.role === 'PENALTY_TARGET' ? -10 : 10,
        requiredMotion: t.role === 'BONUS_TARGET' ? 'SQUAT' : 'JUMPING_JACK',
      })),
      defaultObjectLifeMs: 2600,
    },
  };

  return {
    id: '',
    gameKey: slug,
    version: 1,
    template: 'FRUIT_SLASH',
    title: pkg.game?.title || 'Fruit Slash',
    description: pkg.game?.description || '',
    minAppVersion: '0.2.0',
    category: pkg.game?.category || 'FUN',
    tags: [],
    orientation: pkg.game?.orientation || 'LANDSCAPE',
    cameraRequirement: 'HAND_TARGET',
    supportedMotions: pkg.validation?.requiredMotions || ['JUMPING_JACK', 'SQUAT'],
    levels: [level],
    assets: {
      background: pkg.assets?.background || '',
      character: '',
    },
  };
}
```

- [ ] **Step 4: Write fruit-slash simulator**

Create `src/recipes/fruit-slash/simulator.ts`:

```ts
import type { SimState } from '@/lib/game-simulator';
import type { SpawnedTarget } from '@/lib/types';
import type { MotionResult } from '@/lib/motion-classifier';

interface FruitSlashExtension {
  activeTargets: SpawnedTarget[];
  lastSpawnMs: number;
  targetIdCounter: number;
}

export function createFruitSlashState(): Record<string, any> {
  return {
    activeTargets: [],
    lastSpawnMs: 0,
    targetIdCounter: 0,
  };
}

export function fruitSlashTick(
  state: SimState,
  pkg: any,
  motion: MotionResult,
  deltaMs: number,
): SimState {
  const s = state as SimState & FruitSlashExtension;
  const next = { ...s };
  const spawn = pkg.rules?.spawn;
  if (!spawn) return next;

  const maxTargets = spawn.maxTargetsOnScreen || 3;

  // Spawn logic
  next.lastSpawnMs += deltaMs;
  const interval = spawn.targetEveryMs || 1500;
  const activeCount = next.activeTargets.filter((t: SpawnedTarget) => !t.hit && !t.miss).length;

  if (activeCount < maxTargets && next.lastSpawnMs >= interval) {
    next.lastSpawnMs = 0;
    next.targetIdCounter++;
    const target = pkg.assets?.targets?.[0];
    next.activeTargets = [...next.activeTargets, {
      id: next.targetIdCounter,
      key: target?.key || 'fruit',
      label: target?.label || 'Hedef',
      role: 'PRIMARY_TARGET' as const,
      x: 15 + Math.random() * 70,
      y: 15 + Math.random() * 70,
      spawnedAtMs: next.phaseElapsedMs,
      hit: false,
      hitAtMs: 0,
      miss: false,
    }];
    next.lastEvent = 'Hedef belirdi!';
  }

  // Bonus spawn (time-based cycle)
  const bonusInterval = spawn.bonusEveryMs || 7000;
  const bonusCycle = Math.floor(next.phaseElapsedMs / bonusInterval);
  const prevBonusCycle = Math.floor((next.phaseElapsedMs - deltaMs) / bonusInterval);
  if (bonusCycle > prevBonusCycle) {
    const hasActiveBonus = next.activeTargets.some(
      (t: SpawnedTarget) => t.role === 'BONUS_TARGET' && !t.hit
    );
    if (!hasActiveBonus) {
      next.targetIdCounter++;
      const bonus = pkg.assets?.targets?.find((t: any) => t.role === 'BONUS_TARGET') || pkg.assets?.targets?.[1];
      if (bonus) {
        next.activeTargets = [...next.activeTargets, {
          id: next.targetIdCounter,
          key: bonus.key || 'bonus',
          label: bonus.label || 'Bonus',
          role: 'BONUS_TARGET',
          x: 15 + Math.random() * 70,
          y: 15 + Math.random() * 70,
          spawnedAtMs: next.phaseElapsedMs,
          hit: false,
          hitAtMs: 0,
          miss: false,
        }];
        next.lastEvent = 'Bonus belirdi!';
      }
    }
  }

  // Process motion on change (debounce)
  const currentMotion = motion.motion || (next.bodyInFrame ? 'STAND' : null);
  const lastMotion = (next as any).lastProcessedMotion;
  if (motion.confidence > 0.5 && currentMotion !== lastMotion) {
    next.lastProcessedMotion = currentMotion;
    (next as any).lastProcessedMotionMs = next.phaseElapsedMs;

    const bindings = pkg.rules?.motionBindings || [];
    for (const binding of bindings) {
      if (binding.motion === currentMotion) {
        if (binding.action === 'SLASH_TARGET' || binding.action === 'HIT_BONUS') {
          next.score += pkg.scoring.baseCorrect;
          next.combo++;
          next.maxCombo = Math.max(next.maxCombo, next.combo);
          if (next.combo > 1) {
            next.score += pkg.scoring.comboBonus * Math.min(next.combo, pkg.scoring.maxCombo);
          }
          const targetRole = binding.action === 'HIT_BONUS' ? 'BONUS_TARGET' : 'PRIMARY_TARGET';
          const targetIdx = next.activeTargets.findIndex(
            (t: SpawnedTarget) => t.role === targetRole && !t.hit && !t.miss
          );
          if (targetIdx >= 0) {
            const updated = [...next.activeTargets];
            updated[targetIdx] = { ...updated[targetIdx], hit: true, hitAtMs: next.phaseElapsedMs };
            next.activeTargets = updated;
          }
          next.lastEvent = `${currentMotion} → +${pkg.scoring.baseCorrect}`;
        } else if (binding.action === 'PENALTY') {
          next.score = Math.max(0, next.score + pkg.scoring.badFormPenalty);
          next.combo = 0;
          next.lastEvent = `Kötü form! ${pkg.scoring.badFormPenalty}`;
        }
        break;
      }
    }
  }

  // Clean up old targets (keep hit animations for 600ms, auto-miss after 5s)
  const now = next.phaseElapsedMs;
  next.activeTargets = next.activeTargets.filter((t: SpawnedTarget) => {
    if (t.hit) return now - t.hitAtMs < 600;
    if (t.miss) return false;
    if (now - t.spawnedAtMs > 5000) {
      // Auto-miss
      next.targetsMissed = (next as any).targetsMissed + 1;
      next.combo = 0;
      return false;
    }
    return true;
  });

  return next;
}
```

- [ ] **Step 5: Write fruit-slash overlay**

Create `src/recipes/fruit-slash/overlay.tsx` — move content from `src/components/FruitSlashOverlay.tsx` (the entire existing component).

- [ ] **Step 6: Write fruit-slash index (registration)**

Create `src/recipes/fruit-slash/index.ts`:

```ts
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
  getOverlayProps: (state, pkg) => ({
    targets: (state as any).activeTargets || [],
    phase: state.phase,
  }),

  toMobileFormat: fruitSlashToMobileDto,
};

registerRecipe(plugin);
```

- [ ] **Step 7: Ensure registration happens at import time**

Create `src/recipes/init.ts`:

```ts
// Import all recipe modules to trigger registration
import './fruit-slash';
```

- [ ] **Step 8: Commit**

```bash
git add src/recipes/fruit-slash/ src/recipes/init.ts
git commit -m "feat: add fruit-slash recipe module

Extracts FRUIT_SLASH logic from game-simulator and TestPanel into a self-contained
recipe plugin with simulator, overlay, agent prompt, validator, and mobile format.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 6: Create runner-dodge recipe

**Files:**
- Create: `src/recipes/runner-dodge/index.ts`
- Create: `src/recipes/runner-dodge/simulator.ts`
- Create: `src/recipes/runner-dodge/overlay.tsx`
- Create: `src/recipes/runner-dodge/agent-prompt.ts`
- Create: `src/recipes/runner-dodge/validator.ts`
- Create: `src/recipes/runner-dodge/mobile-format.ts`
- Modify: `src/recipes/init.ts`

- [ ] **Step 1: Write all runner-dodge files**

Follow the same pattern as Task 5 (fruit-slash). Key differences:

**agent-prompt.ts**: DODGE_RUN example with `rules.lanes`, `rules.obstacleEveryMs`, `rules.motionBindings` (DODGE_LOW/DODGE_WIDE actions).

**simulator.ts**: Extends state with `activeTargets`, `lastSpawnMs`, `targetIdCounter`, `laneObstacleSpeed`. Spawns obstacles at random lanes, moves them down with speed×deltaMs. Processes DODGE_LOW/DODGE_WIDE bindings. Misses when obstacle passes y > 100.

**overlay.tsx**: Move from `src/components/DodgeRunOverlay.tsx`.

**validator.ts**: Checks `rules.motionBindings` and `rules.lanes`.

**mobile-format.ts**: Maps to RUNNER_DODGE recipe in GameDefinitionDto format.

- [ ] **Step 2: Commit**

```bash
git add src/recipes/runner-dodge/ src/recipes/init.ts
git commit -m "feat: add runner-dodge recipe module

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 7: Create command-reaction recipe

**Files:**
- Create: `src/recipes/command-reaction/index.ts`
- Create: `src/recipes/command-reaction/simulator.ts`
- Create: `src/recipes/command-reaction/overlay.tsx`
- Create: `src/recipes/command-reaction/agent-prompt.ts`
- Create: `src/recipes/command-reaction/validator.ts`
- Create: `src/recipes/command-reaction/mobile-format.ts`
- Modify: `src/recipes/init.ts`

- [ ] **Step 1: Write all command-reaction files**

**agent-prompt.ts**: SCENE_PLAY example with `rules.commands[]` (prompt, expectedMotion, successScore, failPenalty) and `rules.commandEveryMs`.

**simulator.ts**: Extends state with `currentCommandIndex`, `commandStartPhaseMs`, `lastProcessedMotion`. Auto-advance on timeout (fail penalty). On motion match: score/combo update, advance command. SCENE_PLAY command prompt overlay logic stays in the recipe.

**overlay.tsx**: The SCENE_PLAY full-screen command prompt that was inline in TestPanel.tsx (lines 142-152) moves here as its own overlay component.

**validator.ts**: Checks `rules.commands` array is non-empty.

**mobile-format.ts**: Maps to COMMAND_REACTION recipe.

- [ ] **Step 2: Commit**

```bash
git add src/recipes/command-reaction/ src/recipes/init.ts
git commit -m "feat: add command-reaction recipe module

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 8: Create rep-program recipe

**Files:**
- Create: `src/recipes/rep-program/index.ts`
- Create: `src/recipes/rep-program/simulator.ts`
- Create: `src/recipes/rep-program/overlay.tsx`
- Create: `src/recipes/rep-program/agent-prompt.ts`
- Create: `src/recipes/rep-program/validator.ts`
- Create: `src/recipes/rep-program/mobile-format.ts`
- Modify: `src/recipes/init.ts`

- [ ] **Step 1: Write all rep-program files**

**agent-prompt.ts**: FIT_CHALLENGE example with `rules.steps[]` (title, motion, durationSec, targetReps) and `rules.restSec`.

**simulator.ts**: Extends state with `currentStepIndex`, `stepElapsedMs`. Advances to next step when step duration elapsed. Motion match scores per rep with cooldown.

**overlay.tsx**: Move from `src/components/FitChallengeOverlay.tsx`.

**validator.ts**: Checks `rules.steps` array is non-empty.

**mobile-format.ts**: Maps to REP_PROGRAM recipe.

- [ ] **Step 2: Commit**

```bash
git add src/recipes/rep-program/ src/recipes/init.ts
git commit -m "feat: add rep-program recipe module

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 9: Wire up — refactor agent.ts

**Files:**
- Modify: `src/lib/agent.ts`

- [ ] **Step 1: Replace hardcoded system prompt with builder**

Replace the `SYSTEM_PROMPT` constant and the hardcoded examples in `src/lib/agent.ts` with:

```ts
import { buildSystemPrompt, clearPromptCache } from './agent-prompt-builder';
import { getRecipeByTemplate } from '@/recipes/registry';
import '@/recipes/init'; // ensure all recipes are registered
```

Replace all the hardcoded prompt content (the entire template literal assigned to `SYSTEM_PROMPT`) with:

```ts
function getSystemPrompt(): string {
  return buildSystemPrompt();
}
```

- [ ] **Step 2: Replace fillTemplateRules with recipe dispatch**

Replace the `fillTemplateRules` function body:

```ts
function fillTemplateRules(pkg: any) {
  const template = pkg.game?.template;
  if (!template) return;

  const recipe = getRecipeByTemplate(template);
  if (recipe) {
    recipe.fillDefaults(pkg);
  }
}
```

- [ ] **Step 3: Remove old hardcoded examples and fillDefaults if-else chain**

Delete the old SCENE_PLAY, DODGE_RUN, FIT_CHALLENGE example JSON strings and the old `fillTemplateRules` function with 4 if-blocks.

- [ ] **Step 4: Commit**

```bash
git add src/lib/agent.ts
git commit -m "refactor: delegate agent prompt and fillDefaults to recipe plugins

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 10: Wire up — refactor validator.ts

**Files:**
- Modify: `src/lib/validator.ts`

- [ ] **Step 1: Replace template-specific checks with recipe dispatch**

In `src/lib/validator.ts`, replace the 4 `if (tpl === ...)` blocks (lines 120-140) with:

```ts
import { getRecipeByTemplate } from '@/recipes/registry';
import '@/recipes/init';

// Inside validatePackage(), replace template blocks with:
const recipe = getRecipeByTemplate(tpl);
if (recipe) {
  const recipeItems = recipe.validate(pkg);
  checklist.push(...recipeItems);
}
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/validator.ts
git commit -m "refactor: delegate template validation to recipe plugins

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 11: Wire up — refactor TestPanel.tsx

**Files:**
- Modify: `src/components/TestPanel.tsx`
- Delete: `src/components/FruitSlashOverlay.tsx`
- Delete: `src/components/DodgeRunOverlay.tsx`
- Delete: `src/components/FitChallengeOverlay.tsx`

- [ ] **Step 1: Replace template-specific imports and conditional renders**

Remove the 3 overlay imports:
```ts
// DELETE these imports:
import FruitSlashOverlay from './FruitSlashOverlay';
import DodgeRunOverlay from './DodgeRunOverlay';
import FitChallengeOverlay from './FitChallengeOverlay';
```

Add recipe import:
```ts
import { getRecipeByTemplate } from '@/recipes/registry';
import '@/recipes/init';
```

Replace the 4 template-specific conditional blocks (SCENE_PLAY command prompt lines 142-152 + 3 overlay blocks lines 155-179) with:

```tsx
{/* Recipe-specific overlay */}
{testActive && isLoaded && (() => {
  const recipe = pkg ? getRecipeByTemplate(pkg.game.template) : null;
  const Overlay = recipe?.OverlayComponent;
  if (!Overlay) return null;
  return <Overlay {...recipe!.getOverlayProps(simState, pkg)} />;
})()}
```

- [ ] **Step 2: Delete old standalone overlay files**

```bash
git rm src/components/FruitSlashOverlay.tsx src/components/DodgeRunOverlay.tsx src/components/FitChallengeOverlay.tsx
```

- [ ] **Step 3: Commit**

```bash
git add src/components/TestPanel.tsx src/components/FruitSlashOverlay.tsx src/components/DodgeRunOverlay.tsx src/components/FitChallengeOverlay.tsx
git commit -m "refactor: use recipe overlay dispatch in TestPanel, delete standalone overlays

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 12: Verify Phase 2 — test existing templates

- [ ] **Step 1: Run type check**

```bash
npx tsc --noEmit
```
Expected: No type errors.

- [ ] **Step 2: Start dev server and test**

```bash
npx next dev -p 3002
```

Test each existing template through the chat:
1. Type "Meyve kesme oyunu yap" → verify FRUIT_SLASH package generates and tests correctly
2. Type "Engelden kaçma oyunu yap" → verify DODGE_RUN works
3. Type "Deve cüce oyunu yap" → verify SCENE_PLAY works
4. Type "Spor egzersiz programı yap" → verify FIT_CHALLENGE works

- [ ] **Step 3: Commit any fixes if needed**

---

## Phase 3: Add 6 New Recipes

### Task 13: Add target-hit recipe (WHACK_A_MOLE, TARGET_HIT, POSE_CONTACT_TARGETS, CATCH_FALLING)

**Files:**
- Create: `src/recipes/target-hit/` (6 files) + update `src/recipes/init.ts`

- [ ] **Step 1: Write all target-hit files**

**agent-prompt.ts**: WHACK_A_MOLE example with `rules.targets[]` (targetId, x, y, radius, hitBy, points) and `rules.spawn` (spawnMode STATIC|SEQUENCE|RANDOM, intervalMs, visibleMs, maxActiveTargets). Camera: UPPER_BODY.

**simulator.ts**: Extends state with `activeTargets`, `targetSpawnQueue`, `lastSpawnMs`. In STATIC mode all targets visible. In RANDOM mode one target appears at a time. Target hit when camera keypoints (wrists) overlap target zone. No motion classifier needed — uses raw keypoint positions.

**overlay.tsx**: Renders targets as circles at x/y positions with radius. Hit animation (pulse/scale). Color-coded by target type. Score popup on hit.

**validator.ts**: Checks `rules.targets[]` array with at least 1 target, each having x, y, radius, hitBy.

**mobile-format.ts**: Maps targets to sceneConfig.objects with hit zones.

- [ ] **Step 2: Commit**

```bash
git add src/recipes/target-hit/ src/recipes/init.ts
git commit -m "feat: add target-hit recipe (WHACK_A_MOLE, TARGET_HIT, etc.)

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 14: Add quiz recipe (QUIZ, TRUE_FALSE)

**Files:**
- Create: `src/recipes/quiz/` (6 files) + update `src/recipes/init.ts`

- [ ] **Step 1: Write all quiz files**

**agent-prompt.ts**: QUIZ example with `rules.questions[]` (questionId, prompt, choices[4], correctIndex). Camera: NONE. No startGate body check needed.

**simulator.ts**: No camera/motion needed. Tracks current question index, score per correct answer. State: `currentQuestionIndex`, `questions`, `answered`. Each question has a timer (configurable). Answer selection is simulated — for testing, correct/wrong answers alternate.

**overlay.tsx**: Shows current question with 2-4 choice buttons. Highlights correct/wrong after selection. Progress indicator (question 3/10).

**validator.ts**: Checks `rules.questions[]` array with at least 1 question, each with prompt and 2-4 choices.

**mobile-format.ts**: Maps to QUIZ template with questions in config.

- [ ] **Step 2: Commit**

```bash
git add src/recipes/quiz/ src/recipes/init.ts
git commit -m "feat: add quiz recipe (QUIZ, TRUE_FALSE)

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 15: Add memory-match recipe (FLASHCARD, MEMORY_MATCH, MATCH_PAIRS)

**Files:**
- Create: `src/recipes/memory-match/` (6 files) + update `src/recipes/init.ts`

- [ ] **Step 1: Write all memory-match files**

**agent-prompt.ts**: MEMORY_MATCH example with `rules.pairs[]` (pairId, left{text}, right{text}) or FLASHCARD with `rules.cards[]` (cardId, frontText, backText). Camera: NONE.

**simulator.ts**: No camera. For MEMORY_MATCH: grid of face-down cards, click to flip, match if left-right pair. For FLASHCARD: single card, click to flip, swipe to advance.

**overlay.tsx**: Grid of cards (MEMORY_MATCH) or single flip card (FLASHCARD).

**validator.ts**: Checks `rules.pairs[]` or `rules.cards[]` array is non-empty.

**mobile-format.ts**: Maps to appropriate mobile template.

- [ ] **Step 2: Commit**

```bash
git add src/recipes/memory-match/ src/recipes/init.ts
git commit -m "feat: add memory-match recipe (FLASHCARD, MEMORY_MATCH, MATCH_PAIRS)

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 16: Add hold-challenge recipe (POSE_HOLD)

**Files:**
- Create: `src/recipes/hold-challenge/` (6 files) + update `src/recipes/init.ts`

- [ ] **Step 1: Write all hold-challenge files**

**agent-prompt.ts**: POSE_HOLD example with `rules.hold` (poseType PLANK|BALANCE|CUSTOM, targetHoldSec, graceMs, minConfidence). Camera: FULL_BODY.

**simulator.ts**: Extends state with `holdPhase` (NOT_STARTED|HOLDING|HELD|BROKEN), `holdStartMs`, `totalHoldMs`. Tracks continuous pose hold time. Grace period for brief pose loss. Score on successful hold duration.

**overlay.tsx**: Timer counting up to target, progress ring, pose name display. Green when holding, red when broken.

**validator.ts**: Checks `rules.hold` with poseType and targetHoldSec.

**mobile-format.ts**: Maps to HOLD_CHALLENGE mobile recipe.

- [ ] **Step 2: Commit**

```bash
git add src/recipes/hold-challenge/ src/recipes/init.ts
git commit -m "feat: add hold-challenge recipe (POSE_HOLD)

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 17: Add motion-sequence recipe (MOTION_SEQUENCE, RHYTHM_MOTION)

**Files:**
- Create: `src/recipes/motion-sequence/` (6 files) + update `src/recipes/init.ts`

- [ ] **Step 1: Write all motion-sequence files**

**agent-prompt.ts**: MOTION_SEQUENCE example with `rules.sequence[]` (motion, timingMs, toleranceMs, points) — a sequence of motions that must be performed in order with specific timing. Camera: FULL_BODY.

**simulator.ts**: Extends state with `sequenceIndex`, `sequenceTimer`, `nextMotionWindow`. Player must perform the next motion in sequence within a timing window. Missed timing = penalty. Complete sequence = bonus.

**overlay.tsx**: Shows upcoming motion with timing bar, rhythm indicators. Color-coded by timing accuracy (perfect/good/miss).

**validator.ts**: Checks `rules.sequence[]` array is non-empty.

**mobile-format.ts**: Maps to MOTION_SEQUENCE / RHYTHM_MOTION mobile template.

- [ ] **Step 2: Commit**

```bash
git add src/recipes/motion-sequence/ src/recipes/init.ts
git commit -m "feat: add motion-sequence recipe (MOTION_SEQUENCE, RHYTHM_MOTION)

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 18: Add program-flow recipe (PROGRAM_FLOW, HYBRID_SCENE, ENDLESS_RUNNER, CAMERA_ARCADE_OVERLAY, COLLECT_ITEMS)

**Files:**
- Create: `src/recipes/program-flow/` (6 files) + update `src/recipes/init.ts`

- [ ] **Step 1: Write all program-flow files**

**agent-prompt.ts**: PROGRAM_FLOW example with `rules.steps[]` using ProgramStepDto types (MOTION_REPS, HOLD_POSE, REST, INSTRUCTION, PLAY_GAME). Each step can embed a sub-game. Camera: FULL_BODY.

**simulator.ts**: Extends state with `currentStepIndex`, `stepElapsedMs`, `embeddedGame`. Steps advance sequentially. PLAY_GAME type steps delegate to embedded sub-recipes (using `getRecipe()` for the sub-game). Most complex recipe — hybrid of rep-program + embedded mini-games.

**overlay.tsx**: Shows current step title, progress across steps, embedded game area for PLAY_GAME steps.

**validator.ts**: Checks `rules.steps[]` array is non-empty with valid step types.

**mobile-format.ts**: Maps to PROGRAM_FLOW / HYBRID_SCENE with programSteps array.

- [ ] **Step 2: Commit**

```bash
git add src/recipes/program-flow/ src/recipes/init.ts
git commit -m "feat: add program-flow recipe (PROGRAM_FLOW, HYBRID_SCENE, etc.)

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 19: Update templates.ts with all 26 templates

**Files:**
- Modify: `src/lib/templates.ts`

- [ ] **Step 1: Extend TEMPLATES to include all 26 mobile templates**

Add new entries to the `TEMPLATES` record and add `'NONE'` to `VALID_CAMERA_REQUIREMENTS`.

Add TARGET_HIT, ENDLESS_RUNNER, WHACK_A_MOLE, POSE_CONTACT_TARGETS, CAMERA_ARCADE_OVERLAY, RHYTHM_MOTION, POSE_HOLD, REP_COUNTER, MOTION_SEQUENCE, INTERVAL_WORKOUT, QUIZ, FLASHCARD, MEMORY_MATCH, TRUE_FALSE, MATCH_PAIRS, REACTION, CATCH_FALLING, AVOID_OBSTACLE, COLLECT_ITEMS, PROGRAM_FLOW, HYBRID_SCENE.

Each entry specifies: id, name, description, suitableCategories, requiredCamera (NONE for education templates), defaultOrientation, supportedMotions, requiredAssets, bodyGateRequired (false for quiz/memory).

- [ ] **Step 2: Commit**

```bash
git add src/lib/templates.ts
git commit -m "feat: add all 26 mobile runtime templates to catalog

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>"
```

---

### Task 20: Final verification

- [ ] **Step 1: TypeScript check**

```bash
npx tsc --noEmit
```
Expected: No errors.

- [ ] **Step 2: Build check**

```bash
npx next build
```
Expected: Successful build.

- [ ] **Step 3: Dev server smoke test**

```bash
npx next dev -p 3002
```

Test:
1. "Meyve kesme oyunu yap" → FRUIT_SLASH ✓
2. "Deve cüce oyunu yap" → SCENE_PLAY ✓
3. "Engelden kaçma oyunu yap" → DODGE_RUN ✓
4. "Spor programı yap" → FIT_CHALLENGE ✓
5. "Quiz oyunu yap, 5 soru olsun" → QUIZ (NEW) ✓
6. "Whack a mole tarzı hedef vurma oyunu yap" → TARGET_HIT (NEW) ✓

- [ ] **Step 4: Final commit if needed**
