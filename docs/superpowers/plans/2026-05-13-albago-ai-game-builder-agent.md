# AlbaGo AI Game Builder Agent — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Next.js 14 web app where users describe games in natural language (Turkish), the AI generates AlbaGo-compatible game packages, and the user can live-test them with webcam motion detection before downloading.

**Architecture:** Next.js 14 App Router with 3-panel layout (Chat, Live Test, Package). Claude API generates game packages. MediaPipe Pose provides browser-based motion detection for 8 movements. Validation engine checks all 18 quality criteria before package delivery.

**Tech Stack:** Next.js 14, React 18, TypeScript, Tailwind CSS, Anthropic SDK (@anthropic-ai/sdk), MediaPipe Pose (@mediapipe/pose), canvas API for skeleton overlay.

---

## File Structure

```
AlbaPa/
├── src/
│   ├── app/
│   │   ├── page.tsx                 # 3-Panel main layout
│   │   ├── layout.tsx               # Root layout + metadata
│   │   ├── globals.css              # Tailwind imports
│   │   └── api/
│   │       ├── generate/route.ts    # POST: game package generation
│   │       └── health/route.ts      # GET: API status check
│   ├── components/
│   │   ├── ChatPanel.tsx            # Chat interface panel
│   │   ├── TestPanel.tsx            # Camera + motion test panel
│   │   ├── PackagePanel.tsx         # JSON viewer + download
│   │   ├── ValidationChecklist.tsx  # 18-item quality checklist
│   │   ├── MotionOverlay.tsx        # Canvas skeleton overlay
│   │   └── ScoreDisplay.tsx         # Live score + combo display
│   ├── lib/
│   │   ├── types.ts                 # All TypeScript types
│   │   ├── templates.ts             # 4 template definitions + rules
│   │   ├── validator.ts             # 18-checklist validation engine
│   │   ├── agent.ts                 # Claude API agent
│   │   ├── motion-classifier.ts     # Landmark → motion classifier
│   │   └── game-simulator.ts        # In-browser game simulation engine
│   └── hooks/
│       ├── useGameSession.ts        # Game session state management
│       ├── useMotionDetection.ts    # MediaPipe Pose hook
│       └── useCamera.ts             # Camera access hook
├── public/
│   └── mediapipe/                   # MediaPipe WASM files
├── docs/superpowers/
│   ├── specs/2026-05-13-albago-ai-game-builder-agent-design.md
│   └── plans/2026-05-13-albago-ai-game-builder-agent.md
├── .env.local                       # ANTHROPIC_API_KEY
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── next.config.js
└── postcss.config.mjs
```

---

### Task 1: Project Scaffolding

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `next.config.js`
- Create: `tailwind.config.ts`
- Create: `postcss.config.mjs`
- Create: `src/app/globals.css`
- Create: `src/app/layout.tsx`

- [ ] **Step 1: Initialize Next.js project**

Run:
```bash
cd C:/Users/user/Desktop/AlbaPa && npx create-next-app@14 . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --no-turbopack
```
Expected: Next.js 14 project created with TypeScript and Tailwind.

- [ ] **Step 2: Install additional dependencies**

Run:
```bash
cd C:/Users/user/Desktop/AlbaPa && npm install @anthropic-ai/sdk @mediapipe/pose @mediapipe/camera_utils @mediapipe/drawing_utils react-json-view-lite
```
Expected: All dependencies installed successfully.

- [ ] **Step 3: Create .env.local**

Write `C:\Users\user\Desktop\AlbaPa\.env.local`:
```
ANTHROPIC_API_KEY=your-api-key-here
```
(and add to .gitignore)

- [ ] **Step 4: Commit**

Run:
```bash
cd C:/Users/user/Desktop/AlbaPa && git init && git add -A && git commit -m "feat: scaffold Next.js 14 project with TypeScript and Tailwind"
```

---

### Task 2: Type Definitions

**Files:**
- Create: `src/lib/types.ts`

- [ ] **Step 1: Write types file**

Write `C:\Users\user\Desktop\AlbaPa\src\lib\types.ts`:

```typescript
// ===== Enums =====
export type Template = 'SCENE_PLAY' | 'FRUIT_SLASH' | 'DODGE_RUN' | 'FIT_CHALLENGE';
export type Category = 'FUN' | 'SPORT' | 'EDUCATION';
export type Orientation = 'PORTRAIT' | 'LANDSCAPE' | 'AUTO';
export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD' | 'CHALLENGE';
export type CameraRequirement = 'NONE' | 'UPPER_BODY' | 'FULL_BODY' | 'HAND_TARGET' | 'POSE';
export type Motion = 'SQUAT' | 'JUMPING_JACK' | 'JUMP_ROPE' | 'PLANK_HOLD' | 'LEFT_HAND_HIT' | 'RIGHT_HAND_HIT' | 'BAD_FORM' | 'USER_OUT_OF_FRAME';
export type RuleType = 'motion_to_score' | 'motion_to_target_hit' | 'motion_to_bonus' | 'motion_to_penalty' | 'timed_sequence' | 'scene_command' | 'dodge_obstacle' | 'hold_pose' | 'combo_chain';
export type TargetRole = 'PRIMARY_TARGET' | 'BONUS_TARGET' | 'OBSTACLE' | 'PENALTY_TARGET';
export type AssetType = 'cover' | 'background' | 'targets' | 'characters' | 'icons';

// ===== Assets =====
export interface AssetImage {
  key: string;
  label: string;
  url: string;
  role: TargetRole;
}

export interface Assets {
  cover: string;
  background?: string;
  targets?: AssetImage[];
  characters?: AssetImage[];
  icons?: AssetImage[];
}

// ===== Start Gate =====
export interface StartGate {
  requireCameraPermission: boolean;
  requireBodyInFrame: boolean;
  stableBodyMs: number;
  countdownSec: number;
  resetCountdownOnBodyLost: boolean;
}

// ===== Game Metadata =====
export interface GameMeta {
  title: string;
  slug: string;
  description: string;
  category: Category;
  template: Template;
  orientation: Orientation;
  difficulty: Difficulty;
  durationSec: number;
  cameraRequirement: CameraRequirement;
}

// ===== Rules =====
export interface MotionBinding {
  motion: Motion;
  action: 'SLASH_TARGET' | 'HIT_BONUS' | 'PENALTY' | 'DODGE_LOW' | 'DODGE_WIDE' | 'SCORE' | 'COMBO';
  targetKey?: string;
}

export interface SpawnRules {
  targetEveryMs: number;
  maxTargetsOnScreen: number;
  bonusEveryMs?: number;
}

export interface SceneCommand {
  prompt: string;
  expectedMotion: Motion | 'STAND';
  successScore: number;
  failPenalty: number;
}

export interface DodgeRules {
  lanes: number;
  obstacleEveryMs: number;
  motionBindings: MotionBinding[];
}

export interface FitStep {
  title: string;
  motion: Motion;
  durationSec: number;
  targetReps: number;
}

export interface GameRules {
  spawn?: SpawnRules;
  motionBindings?: MotionBinding[];
  commands?: SceneCommand[];
  commandEveryMs?: number;
  steps?: FitStep[];
  restSec?: number;
  lanes?: number;
  obstacleEveryMs?: number;
}

// ===== Scoring =====
export interface Scoring {
  baseCorrect: number;
  comboBonus: number;
  wrongPenalty: number;
  badFormPenalty: number;
  outOfFramePenalty: number;
  maxCombo: number;
}

// ===== Validation =====
export interface ValidationReport {
  runtimeCompatible: boolean;
  templateSupported: boolean;
  unsupportedFeatures: string[];
  requiredMotions: Motion[];
  supportedMotions: Motion[];
  missingAssets: string[];
  warnings: string[];
  blockingIssues?: string[];
}

// ===== Test Plan =====
export interface TestPlan {
  webPreview: string[];
  pcCamera: string[];
  mobile: string[];
}

// ===== Runtime Target =====
export interface RuntimeTarget {
  minAppVersion: string;
  template: Template;
}

// ===== Full Package =====
export interface AlbaGoGamePackage {
  schemaVersion: '1.0';
  packageType: 'ALBAGO_GAME_PACKAGE';
  createdBy: 'AI_GAME_BUILDER_AGENT';
  createdAt: string;
  language: 'tr';
  runtimeTarget: RuntimeTarget;
  game: GameMeta;
  assets: Assets;
  startGate: StartGate;
  rules: GameRules;
  scoring: Scoring;
  validation: ValidationReport;
  testPlan: TestPlan;
}

// ===== Chat =====
export interface ChatMessage {
  id: string;
  role: 'user' | 'agent';
  content: string;
  timestamp: number;
  package?: AlbaGoGamePackage;
}

// ===== Test Session =====
export type TestPhase = 'IDLE' | 'BODY_CHECK' | 'COUNTDOWN' | 'PLAYING' | 'COMPLETE' | 'BODY_LOST';

export interface TestSession {
  phase: TestPhase;
  score: number;
  combo: number;
  maxCombo: number;
  countdownValue: number;
  elapsedMs: number;
  detectedMotion: Motion | null;
  bodyInFrame: boolean;
  summary: string | null;
}

// ===== Validation Checklist Item =====
export interface ChecklistItem {
  key: string;
  label: string;
  passed: boolean;
}

export type Checklist = ChecklistItem[];
```

- [ ] **Step 2: Verify TypeScript compilation**

Run:
```bash
cd C:/Users/user/Desktop/AlbaPa && npx tsc --noEmit
```
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: add complete TypeScript type definitions for AlbaGo game package"
```

---

### Task 3: Template Definitions and Game Rules

**Files:**
- Create: `src/lib/templates.ts`

- [ ] **Step 1: Write templates library**

Write `C:\Users\user\Desktop\AlbaPa\src\lib\templates.ts`:

```typescript
import type { Template, Motion, CameraRequirement, Category, Orientation } from './types';

export interface TemplateDefinition {
  id: Template;
  name: string;
  description: string;
  suitableCategories: Category[];
  requiredCamera: CameraRequirement;
  defaultOrientation: Orientation;
  supportedMotions: Motion[];
  requiredAssets: ('cover' | 'background' | 'targets')[];
  bodyGateRequired: boolean;
  minDurationSec: number;
  maxDurationSec: number;
  defaultDurationSec: number;
}

export const TEMPLATES: Record<Template, TemplateDefinition> = {
  SCENE_PLAY: {
    id: 'SCENE_PLAY',
    name: 'Komut Takip Oyunu',
    description: 'Kullanıcıya komut gösterilir, doğru hareket beklenir. Deve-Cüce benzeri.',
    suitableCategories: ['FUN', 'EDUCATION', 'SPORT'],
    requiredCamera: 'FULL_BODY',
    defaultOrientation: 'PORTRAIT',
    supportedMotions: ['SQUAT', 'STAND' as any, 'JUMPING_JACK', 'BAD_FORM', 'USER_OUT_OF_FRAME'],
    requiredAssets: ['cover'],
    bodyGateRequired: true,
    minDurationSec: 30,
    maxDurationSec: 120,
    defaultDurationSec: 60,
  },
  FRUIT_SLASH: {
    id: 'FRUIT_SLASH',
    name: 'Hedef Kesme Oyunu',
    description: 'Ekranda hedef objeler çıkar, hareketlerle kesilir/vurulur.',
    suitableCategories: ['FUN', 'SPORT'],
    requiredCamera: 'FULL_BODY',
    defaultOrientation: 'LANDSCAPE',
    supportedMotions: ['JUMPING_JACK', 'SQUAT', 'LEFT_HAND_HIT', 'RIGHT_HAND_HIT', 'BAD_FORM', 'USER_OUT_OF_FRAME'],
    requiredAssets: ['cover', 'background', 'targets'],
    bodyGateRequired: true,
    minDurationSec: 30,
    maxDurationSec: 120,
    defaultDurationSec: 60,
  },
  DODGE_RUN: {
    id: 'DODGE_RUN',
    name: 'Engelden Kaçış Oyunu',
    description: 'Engelden kaçış, lane switch, hareket tabanlı kaçış.',
    suitableCategories: ['FUN', 'SPORT'],
    requiredCamera: 'FULL_BODY',
    defaultOrientation: 'LANDSCAPE',
    supportedMotions: ['SQUAT', 'JUMPING_JACK', 'LEFT_HAND_HIT', 'RIGHT_HAND_HIT', 'BAD_FORM', 'USER_OUT_OF_FRAME'],
    requiredAssets: ['cover', 'background'],
    bodyGateRequired: true,
    minDurationSec: 30,
    maxDurationSec: 120,
    defaultDurationSec: 60,
  },
  FIT_CHALLENGE: {
    id: 'FIT_CHALLENGE',
    name: 'Spor Görev Akışı',
    description: 'Birden fazla egzersiz sırayla yaptırılır.',
    suitableCategories: ['SPORT'],
    requiredCamera: 'FULL_BODY',
    defaultOrientation: 'PORTRAIT',
    supportedMotions: ['SQUAT', 'JUMPING_JACK', 'JUMP_ROPE', 'PLANK_HOLD', 'BAD_FORM', 'USER_OUT_OF_FRAME'],
    requiredAssets: ['cover'],
    bodyGateRequired: true,
    minDurationSec: 30,
    maxDurationSec: 300,
    defaultDurationSec: 90,
  },
};

export const VALID_MOTIONS: Motion[] = [
  'SQUAT', 'JUMPING_JACK', 'JUMP_ROPE', 'PLANK_HOLD',
  'LEFT_HAND_HIT', 'RIGHT_HAND_HIT', 'BAD_FORM', 'USER_OUT_OF_FRAME',
];

export const VALID_CATEGORIES = ['FUN', 'SPORT', 'EDUCATION'] as const;
export const VALID_ORIENTATIONS = ['PORTRAIT', 'LANDSCAPE', 'AUTO'] as const;
export const VALID_DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD', 'CHALLENGE'] as const;
export const VALID_CAMERA_REQUIREMENTS = ['NONE', 'UPPER_BODY', 'FULL_BODY', 'HAND_TARGET', 'POSE'] as const;

export const DURATION_BY_DIFFICULTY: Record<string, { min: number; max: number; default: number }> = {
  EASY: { min: 30, max: 60, default: 60 },
  MEDIUM: { min: 45, max: 90, default: 60 },
  HARD: { min: 60, max: 120, default: 90 },
  CHALLENGE: { min: 90, max: 300, default: 120 },
};

export const SCORING_LIMITS = {
  baseCorrect: { min: 1, max: 50, default: 10 },
  comboBonus: { min: 0, max: 10, default: 2 },
  wrongPenalty: { min: -20, max: 0, default: -5 },
  badFormPenalty: { min: -20, max: 0, default: -5 },
  outOfFramePenalty: { min: -20, max: 0, default: 0 },
  maxCombo: { min: 3, max: 20, default: 10 },
};
```

- [ ] **Step 2: Verify**

Run:
```bash
cd C:/Users/user/Desktop/AlbaPa && npx tsc --noEmit
```
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: add 4 template definitions and game rule constants"
```

---

### Task 4: Validator Engine (18-Item Checklist)

**Files:**
- Create: `src/lib/validator.ts`

- [ ] **Step 1: Write validator**

Write `C:\Users\user\Desktop\AlbaPa\src\lib\validator.ts`:

```typescript
import type { AlbaGoGamePackage, Checklist } from './types';
import { TEMPLATES, VALID_CATEGORIES, VALID_ORIENTATIONS, VALID_DIFFICULTIES, VALID_CAMERA_REQUIREMENTS, VALID_MOTIONS, SCORING_LIMITS } from './templates';

export function validatePackage(pkg: any): { valid: boolean; checklist: Checklist; errors: string[] } {
  const checklist: Checklist = [];
  const errors: string[] = [];

  const check = (key: string, label: string, passed: boolean, errorMsg?: string) => {
    checklist.push({ key, label, passed });
    if (!passed && errorMsg) errors.push(errorMsg);
  };

  // 1. schemaVersion
  check('schemaVersion', 'schemaVersion var', !!pkg.schemaVersion,
    'schemaVersion eksik');
  check('schemaVersion_value', 'schemaVersion "1.0"', pkg.schemaVersion === '1.0',
    'schemaVersion "1.0" olmalı');

  // 2. packageType
  check('packageType', 'packageType ALBAGO_GAME_PACKAGE',
    pkg.packageType === 'ALBAGO_GAME_PACKAGE',
    'packageType tam olarak ALBAGO_GAME_PACKAGE olmalı');

  // 3. template
  const template = pkg.game?.template;
  const templateDef = template ? TEMPLATES[template] : null;
  check('template', 'template destekli', !!templateDef,
    `'${template}' desteklenen bir template değil. Desteklenenler: SCENE_PLAY, FRUIT_SLASH, DODGE_RUN, FIT_CHALLENGE`);

  // 4. category
  check('category', 'category geçerli', VALID_CATEGORIES.includes(pkg.game?.category as any),
    `'${pkg.game?.category}' geçersiz kategori. Geçerli: FUN, SPORT, EDUCATION`);

  // 5. orientation
  check('orientation', 'orientation geçerli', VALID_ORIENTATIONS.includes(pkg.game?.orientation as any),
    `'${pkg.game?.orientation}' geçersiz orientation. Geçerli: PORTRAIT, LANDSCAPE, AUTO`);

  // 6. cameraRequirement
  check('cameraRequirement', 'cameraRequirement geçerli',
    VALID_CAMERA_REQUIREMENTS.includes(pkg.game?.cameraRequirement as any),
    `'${pkg.game?.cameraRequirement}' geçersiz. Geçerli: NONE, UPPER_BODY, FULL_BODY, HAND_TARGET, POSE`);

  // 7. cover var
  check('cover', 'cover var', !!pkg.assets?.cover, 'cover zorunludur');

  // 8. cover public URL
  const coverUrl = pkg.assets?.cover || '';
  check('cover_public', 'cover public URL',
    (coverUrl.startsWith('https://') || coverUrl.startsWith('http://'))
    && !coverUrl.startsWith('local://')
    && !coverUrl.startsWith('file://'),
    'cover public http/https URL olmalı, local:// veya file:// yasak');

  // 9. local:// yok
  const jsonStr = JSON.stringify(pkg);
  check('no_local', 'local:// yok', !jsonStr.includes('local://'),
    'local:// path yasaktır');

  // 10. file:// yok
  check('no_file', 'file:// yok', !jsonStr.includes('file://'),
    'file:// path yasaktır');

  // 11. hareketler destekli
  const requiredMotions = pkg.validation?.requiredMotions || [];
  const unsupported = requiredMotions.filter((m: string) => !VALID_MOTIONS.includes(m as any));
  check('motions', 'hareketler destekli', unsupported.length === 0,
    `Desteklenmeyen hareketler: ${unsupported.join(', ')}`);

  // 12. scoring sınırlar içinde
  const scoring = pkg.scoring || {};
  const scoringOk =
    scoring.baseCorrect >= SCORING_LIMITS.baseCorrect.min &&
    scoring.baseCorrect <= SCORING_LIMITS.baseCorrect.max &&
    scoring.wrongPenalty >= SCORING_LIMITS.wrongPenalty.min &&
    scoring.wrongPenalty <= SCORING_LIMITS.wrongPenalty.max &&
    scoring.badFormPenalty >= SCORING_LIMITS.badFormPenalty.min &&
    scoring.badFormPenalty <= SCORING_LIMITS.badFormPenalty.max;
  check('scoring', 'scoring sınırlar içinde', scoringOk,
    'Scoring değerleri belirtilen sınırlar dışında');

  // 13. duration makul
  const dur = pkg.game?.durationSec;
  check('duration', `duration makul (${dur}s)`, dur >= 15 && dur <= 300,
    `durationSec 15-300 arası olmalı, şu an: ${dur}`);

  // 14. body gate kamera oyunlarında var
  const camReq = pkg.game?.cameraRequirement;
  if (camReq && camReq !== 'NONE') {
    check('body_gate', 'body gate kamera oyunlarında var',
      pkg.startGate?.requireBodyInFrame === true,
      'Kamera gerektiren oyunda requireBodyInFrame true olmalı');
  } else {
    check('body_gate', 'body gate gerekmiyor (kamera NONE)', true);
  }

  // 15. countdown var
  if (camReq && camReq !== 'NONE') {
    check('countdown', 'countdown var',
      typeof pkg.startGate?.countdownSec === 'number' && pkg.startGate.countdownSec >= 2,
      'Kamera gerektiren oyunda countdownSec en az 2 olmalı');
  } else {
    check('countdown', 'countdown gerekmiyor (kamera NONE)', true);
  }

  // 16. web preview test planı var
  check('test_web', 'web preview test planı var',
    Array.isArray(pkg.testPlan?.webPreview) && pkg.testPlan.webPreview.length > 0,
    'testPlan.webPreview boş olamaz');

  // 17. mobil test planı var
  check('test_mobile', 'mobil test planı var',
    Array.isArray(pkg.testPlan?.mobile) && pkg.testPlan.mobile.length > 0,
    'testPlan.mobile boş olamaz');

  // 18. secret/token yok
  const hasSecret = /token|secret|password|api_key|private_key|bearer/i.test(jsonStr);
  check('no_secret', 'secret/token yok', !hasSecret,
    'Pakette secret, token, API key veya password bulunamaz');

  // Additional: title, description validations
  if (pkg.game?.title) {
    check('title_length', 'title 3-80 karakter',
      pkg.game.title.length >= 3 && pkg.game.title.length <= 80);
  }
  if (pkg.game?.description) {
    check('desc_length', 'description 10-240 karakter',
      pkg.game.description.length >= 10 && pkg.game.description.length <= 240);
  }
  if (pkg.game?.slug) {
    check('slug', 'slug lowercase-kebab-case',
      /^[a-z0-9]+(-[a-z0-9]+)*$/.test(pkg.game.slug));
  }

  const valid = errors.length === 0;

  return { valid, checklist, errors };
}
```

- [ ] **Step 2: Verify**

Run:
```bash
cd C:/Users/user/Desktop/AlbaPa && npx tsc --noEmit
```
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: add 18-item validator engine with full checklist"
```

---

### Task 5: AI Agent Engine (Claude API Integration)

**Files:**
- Create: `src/lib/agent.ts`

- [ ] **Step 1: Create .env.local with placeholder (if not exists)**

Write `C:\Users\user\Desktop\AlbaPa\.env.local`:
```
ANTHROPIC_API_KEY=your-api-key-here
```

- [ ] **Step 2: Write agent engine**

Write `C:\Users\user\Desktop\AlbaPa\src\lib\agent.ts`:

```typescript
import Anthropic from '@anthropic-ai/sdk';
import type { AlbaGoGamePackage } from './types';
import { validatePackage } from './validator';
import { TEMPLATES } from './templates';

const SYSTEM_PROMPT = `Sen AlbaGo AI Game Builder Agent'sın.

Görevin, kullanıcının doğal dille anlattığı oyun fikrini AlbaGo mobil uygulamasının mevcut runtime motoruyla çalışabilecek deklaratif oyun paketine (.albago-game.json) çevirmektir.

Kesin kurallar:
- Mobil, backend veya web panel kodu yazma.
- Sadece ALBAGO_GAME_PACKAGE JSON üret.
- Sadece destekli template kullan: SCENE_PLAY, FRUIT_SLASH, DODGE_RUN, FIT_CHALLENGE.
- Desteklenmeyen template, hareket veya oyun mekaniği uydurma.
- Yeni native kod, JavaScript, Lua, expression eval veya custom script üretme.
- Token, API key, secret, private path veya local dosya yolu isteme/yazma.
- Asset URL'leri public http/https olmalı (https://albago.tr/assets/...).
- cover zorunludur.
- cover ve background ayrı alanlardır.
- local://, file:// ve relative path yasaktır.
- Kamera gerektiren oyunlarda body-in-frame ve 3-2-1 countdown zorunludur.
- Oyun web panelde import edilebilir, validation'dan geçebilir ve mobil runtime'da çalışabilir olmalı.
- Final çıktı her zaman geçerli bir JSON olmalı, markdown bloğu içinde DEĞİL, direkt JSON olarak vermelisin.

Desteklenen hareketler: SQUAT, JUMPING_JACK, JUMP_ROPE, PLANK_HOLD, LEFT_HAND_HIT, RIGHT_HAND_HIT, BAD_FORM, USER_OUT_OF_FRAME
Kategoriler: FUN, SPORT, EDUCATION
Orientation: PORTRAIT, LANDSCAPE, AUTO
Kamera: NONE, UPPER_BODY, FULL_BODY, HAND_TARGET, POSE
Zorluk: EASY, MEDIUM, HARD, CHALLENGE
Süre: 15-300 saniye

Örnek çıktı formatı:
{
  "schemaVersion": "1.0",
  "packageType": "ALBAGO_GAME_PACKAGE",
  "createdBy": "AI_GAME_BUILDER_AGENT",
  "createdAt": "ISO-8601-timestamp",
  "language": "tr",
  "runtimeTarget": {
    "minAppVersion": "0.2.0",
    "template": "FRUIT_SLASH"
  },
  "game": {
    "title": "...",
    "slug": "...",
    "description": "...",
    "category": "FUN",
    "template": "FRUIT_SLASH",
    "orientation": "LANDSCAPE",
    "difficulty": "EASY",
    "durationSec": 60,
    "cameraRequirement": "FULL_BODY"
  },
  "assets": {
    "cover": "https://albago.tr/assets/covers/...",
    "background": "https://albago.tr/assets/backgrounds/...",
    "targets": [{"key": "...", "label": "...", "url": "https://albago.tr/assets/targets/...", "role": "PRIMARY_TARGET"}]
  },
  "startGate": {
    "requireCameraPermission": true,
    "requireBodyInFrame": true,
    "stableBodyMs": 1200,
    "countdownSec": 3,
    "resetCountdownOnBodyLost": true
  },
  "rules": {},
  "scoring": {},
  "validation": {},
  "testPlan": {}
}

Eğer kullanıcı desteklenmeyen bir oyun isterse final JSON üretme. Önce destekli template'e nasıl uyarlanacağını açıkla.
Yanıtında SADECE JSON döndür. JSON dışında hiçbir metin yazma.`;

export interface GenerateResult {
  success: boolean;
  package?: AlbaGoGamePackage;
  error?: string;
  suggestion?: string;
  rawResponse?: string;
}

export async function generateGamePackage(
  userPrompt: string,
  apiKey: string
): Promise<GenerateResult> {
  const anthropic = new Anthropic({ apiKey });

  try {
    const response = await anthropic.messages.create({
      model: 'claude-opus-4-7',
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      messages: [
        { role: 'user', content: userPrompt }
      ],
    });

    const text = response.content
      .filter(block => block.type === 'text')
      .map(block => (block as any).text)
      .join('')
      .trim();

    // Try to parse JSON from response
    let jsonStr = text;
    // Strip markdown code blocks jika varsa
    const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      jsonStr = jsonMatch[1].trim();
    }

    let pkg: any;
    try {
      pkg = JSON.parse(jsonStr);
    } catch {
      return {
        success: false,
        error: 'AI yanıtı geçerli JSON değil.',
        rawResponse: text,
        suggestion: 'Lütfen oyun fikrini daha net tarif edin veya farklı bir template deneyin.',
      };
    }

    // Validate
    const { valid, checklist, errors } = validatePackage(pkg);

    if (!valid) {
      return {
        success: false,
        error: `Validasyon başarısız: ${errors.join('; ')}`,
        rawResponse: text,
        suggestion: generateSuggestion(errors),
      };
    }

    return {
      success: true,
      package: pkg as AlbaGoGamePackage,
      rawResponse: text,
    };
  } catch (error: any) {
    return {
      success: false,
      error: `API hatası: ${error.message || 'Bilinmeyen hata'}`,
      suggestion: 'API bağlantısı başarısız. API key\'i ve internet bağlantısını kontrol edin.',
    };
  }
}

export async function refineGamePackage(
  currentJson: string,
  feedback: string,
  apiKey: string
): Promise<GenerateResult> {
  const anthropic = new Anthropic({ apiKey });

  try {
    const response = await anthropic.messages.create({
      model: 'claude-opus-4-7',
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: `Mevcut oyun paketi:\n${currentJson}\n\nKullanıcı düzeltme isteği: ${feedback}\n\nLütfen paketi düzelt ve SADECE güncellenmiş JSON'u döndür.`
        },
      ],
    });

    const text = response.content
      .filter(block => block.type === 'text')
      .map(block => (block as any).text)
      .join('')
      .trim();

    let jsonStr = text;
    const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      jsonStr = jsonMatch[1].trim();
    }

    let pkg: any;
    try {
      pkg = JSON.parse(jsonStr);
    } catch {
      return {
        success: false,
        error: 'AI düzeltme yanıtı geçerli JSON değil.',
        rawResponse: text,
      };
    }

    const { valid, checklist, errors } = validatePackage(pkg);

    if (!valid) {
      return {
        success: false,
        error: `Düzeltilmiş paket validasyondan geçemedi: ${errors.join('; ')}`,
        rawResponse: text,
      };
    }

    return {
      success: true,
      package: pkg as AlbaGoGamePackage,
      rawResponse: text,
    };
  } catch (error: any) {
    return {
      success: false,
      error: `API hatası: ${error.message || 'Bilinmeyen hata'}`,
    };
  }
}

function generateSuggestion(errors: string[]): string {
  if (errors.some(e => e.includes('template'))) {
    return 'Desteklenen template\'ler: SCENE_PLAY, FRUIT_SLASH, DODGE_RUN, FIT_CHALLENGE. Oyun fikrinizi bunlardan birine uyarlamayı deneyin.';
  }
  if (errors.some(e => e.includes('cover'))) {
    return 'Oyun için bir cover görseli URL\'si belirtin (https://albago.tr/assets/covers/...).';
  }
  if (errors.some(e => e.includes('hareket'))) {
    return 'Desteklenen hareketler: SQUAT, JUMPING_JACK, JUMP_ROPE, PLANK_HOLD, LEFT_HAND_HIT, RIGHT_HAND_HIT.';
  }
  return 'Lütfen oyun fikrini daha detaylı tarif edin.';
}
```

- [ ] **Step 3: Verify compilation**

Run:
```bash
cd C:/Users/user/Desktop/AlbaPa && npx tsc --noEmit
```
Expected: No errors.

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "feat: add AI agent engine with Claude API integration"
```

---

### Task 6: API Routes

**Files:**
- Create: `src/app/api/generate/route.ts`
- Create: `src/app/api/health/route.ts`

- [ ] **Step 1: Write generate route**

Write `C:\Users\user\Desktop\AlbaPa\src\app\api\generate\route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { generateGamePackage, refineGamePackage } from '@/lib/agent';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { prompt, action, currentPackage, feedback } = body;

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey || apiKey === 'your-api-key-here') {
      return NextResponse.json(
        { success: false, error: 'ANTHROPIC_API_KEY tanımlanmamış. .env.local dosyasını kontrol edin.' },
        { status: 500 }
      );
    }

    if (action === 'refine' && currentPackage && feedback) {
      const result = await refineGamePackage(
        JSON.stringify(currentPackage),
        feedback,
        apiKey
      );
      return NextResponse.json(result);
    }

    if (!prompt) {
      return NextResponse.json(
        { success: false, error: 'prompt zorunludur' },
        { status: 400 }
      );
    }

    const result = await generateGamePackage(prompt, apiKey);
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: `Sunucu hatası: ${error.message}` },
      { status: 500 }
    );
  }
}
```

- [ ] **Step 2: Write health route**

Write `C:\Users\user\Desktop\AlbaPa\src\app\api\health\route.ts`:

```typescript
import { NextResponse } from 'next/server';

export async function GET() {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  return NextResponse.json({
    status: 'ok',
    anthropicConfigured: !!apiKey && apiKey !== 'your-api-key-here',
    timestamp: new Date().toISOString(),
  });
}
```

- [ ] **Step 3: Verify**

Run:
```bash
cd C:/Users/user/Desktop/AlbaPa && npx tsc --noEmit
```
Expected: No errors.

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "feat: add API routes for game generation and health check"
```

---

### Task 7: Chat Panel Component

**Files:**
- Create: `src/components/ChatPanel.tsx`

- [ ] **Step 1: Write ChatPanel**

Write `C:\Users\user\Desktop\AlbaPa\src\components\ChatPanel.tsx`:

```typescript
'use client';

import { useState, useRef, useEffect } from 'react';
import type { ChatMessage, AlbaGoGamePackage } from '@/lib/types';

interface ChatPanelProps {
  messages: ChatMessage[];
  onSend: (prompt: string) => void;
  onRefine: (feedback: string) => void;
  onTest: (pkg: AlbaGoGamePackage) => void;
  loading: boolean;
  hasPackage: boolean;
}

export default function ChatPanel({ messages, onSend, onRefine, onTest, loading, hasPackage }: ChatPanelProps) {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    onSend(input.trim());
    setInput('');
  };

  return (
    <div className="flex flex-col h-full bg-gray-900 border-r border-gray-700">
      <div className="p-3 bg-gray-800 border-b border-gray-700">
        <h2 className="text-sm font-bold text-white uppercase tracking-wider">Oyun Sohbeti</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.length === 0 && (
          <div className="text-gray-500 text-sm text-center mt-8">
            <p className="text-lg mb-2">🎮</p>
            <p>Oyun fikrini doğal dille yaz.</p>
            <p className="text-xs mt-1 text-gray-600">Örnek: &quot;Meyve kesme oyunu yap, jumping jack ile kesilsin squat ile bonus gelsin&quot;</p>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`p-3 rounded-lg max-w-[90%] ${
              msg.role === 'user'
                ? 'bg-blue-600 text-white ml-auto'
                : 'bg-gray-800 text-gray-200'
            }`}
          >
            <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
            {msg.package && (
              <button
                onClick={() => onTest(msg.package!)}
                className="mt-2 px-3 py-1.5 bg-green-600 hover:bg-green-500 text-white text-xs rounded transition-colors"
              >
                Paketi Canlı Test Et
              </button>
            )}
            <span className="text-[10px] text-gray-400 block mt-1">
              {new Date(msg.timestamp).toLocaleTimeString('tr-TR')}
            </span>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="p-3 bg-gray-800 border-t border-gray-700">
        {loading ? (
          <div className="flex items-center gap-2 text-gray-400 text-sm p-2">
            <div className="animate-spin h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full" />
            Paket üretiliyor...
          </div>
        ) : (
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={hasPackage ? 'Düzeltme iste...' : 'Oyun fikrini yaz...'}
              className="flex-1 bg-gray-700 text-white text-sm px-3 py-2 rounded border border-gray-600 focus:border-blue-500 focus:outline-none"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-600 text-white text-sm rounded transition-colors disabled:cursor-not-allowed"
            >
              {hasPackage ? 'Düzelt' : 'Gönder'}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
```

- [ ] **Step 2: Verify**

Run:
```bash
cd C:/Users/user/Desktop/AlbaPa && npx tsc --noEmit
```
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: add ChatPanel component with message history"
```

---

### Task 8: Validation Checklist Component

**Files:**
- Create: `src/components/ValidationChecklist.tsx`

- [ ] **Step 1: Write ValidationChecklist**

Write `C:\Users\user\Desktop\AlbaPa\src\components\ValidationChecklist.tsx`:

```typescript
'use client';

import type { Checklist } from '@/lib/types';

interface ValidationChecklistProps {
  checklist: Checklist;
}

export default function ValidationChecklist({ checklist }: ValidationChecklistProps) {
  const passed = checklist.filter(c => c.passed).length;
  const total = checklist.length;
  const allPassed = passed === total;

  return (
    <div className="p-3">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider">Validasyon</h3>
        <span className={`text-xs font-bold px-2 py-0.5 rounded ${
          allPassed ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
        }`}>
          {passed}/{total}
        </span>
      </div>
      <div className="space-y-1 max-h-64 overflow-y-auto">
        {checklist.map((item) => (
          <div
            key={item.key}
            className={`flex items-center gap-2 text-xs p-1.5 rounded ${
              item.passed ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'
            }`}
          >
            <span className="flex-shrink-0">{item.passed ? '✓' : '✗'}</span>
            <span>{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify**

Run:
```bash
cd C:/Users/user/Desktop/AlbaPa && npx tsc --noEmit
```
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: add ValidationChecklist component"
```

---

### Task 9: Package Panel Component

**Files:**
- Create: `src/components/PackagePanel.tsx`

- [ ] **Step 1: Write PackagePanel**

Write `C:\Users\user\Desktop\AlbaPa\src\components\PackagePanel.tsx`:

```typescript
'use client';

import type { AlbaGoGamePackage, Checklist } from '@/lib/types';
import ValidationChecklist from './ValidationChecklist';

interface PackagePanelProps {
  pkg: AlbaGoGamePackage | null;
  checklist: Checklist;
  onDownload: () => void;
  validationPassed: boolean;
}

export default function PackagePanel({ pkg, checklist, onDownload, validationPassed }: PackagePanelProps) {
  if (!pkg) {
    return (
      <div className="flex flex-col h-full bg-gray-900">
        <div className="p-3 bg-gray-800 border-b border-gray-700">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider">Paket</h2>
        </div>
        <div className="flex-1 flex items-center justify-center text-gray-600 text-sm">
          <p>Henüz paket üretilmedi.</p>
        </div>
      </div>
    );
  }

  const handleDownload = () => {
    const blob = new Blob([JSON.stringify(pkg, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${pkg.game.slug}.albago-game.json`;
    a.click();
    URL.revokeObjectURL(url);
    onDownload();
  };

  return (
    <div className="flex flex-col h-full bg-gray-900 border-l border-gray-700">
      <div className="p-3 bg-gray-800 border-b border-gray-700 flex items-center justify-between">
        <h2 className="text-sm font-bold text-white uppercase tracking-wider">Paket</h2>
        {pkg && (
          <span className="text-xs px-2 py-0.5 rounded bg-blue-600 text-white">
            {pkg.game.template}
          </span>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Game Info */}
        <div className="p-3 border-b border-gray-700/50">
          <h3 className="text-sm font-semibold text-white">{pkg.game.title}</h3>
          <p className="text-xs text-gray-400 mt-1">{pkg.game.description}</p>
          <div className="flex flex-wrap gap-1 mt-2">
            <span className="text-[10px] px-1.5 py-0.5 bg-gray-700 text-gray-300 rounded">
              {pkg.game.category}
            </span>
            <span className="text-[10px] px-1.5 py-0.5 bg-gray-700 text-gray-300 rounded">
              {pkg.game.difficulty}
            </span>
            <span className="text-[10px] px-1.5 py-0.5 bg-gray-700 text-gray-300 rounded">
              {pkg.game.durationSec}s
            </span>
            <span className="text-[10px] px-1.5 py-0.5 bg-gray-700 text-gray-300 rounded">
              {pkg.game.orientation}
            </span>
          </div>
        </div>

        {/* Validation Checklist */}
        <ValidationChecklist checklist={checklist} />

        {/* Scoring */}
        <div className="p-3 border-t border-gray-700/50">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-2">Skorlama</h3>
          <div className="grid grid-cols-3 gap-1 text-[10px]">
            <div className="bg-gray-800 p-1.5 rounded text-center">
              <span className="text-green-400">+{pkg.scoring.baseCorrect}<br/>doğru</span>
            </div>
            <div className="bg-gray-800 p-1.5 rounded text-center">
              <span className="text-yellow-400">+{pkg.scoring.comboBonus}<br/>combo</span>
            </div>
            <div className="bg-gray-800 p-1.5 rounded text-center">
              <span className="text-red-400">{pkg.scoring.wrongPenalty}<br/>yanlış</span>
            </div>
          </div>
        </div>

        {/* Motions */}
        <div className="p-3 border-t border-gray-700/50">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-2">Hareketler</h3>
          <div className="flex flex-wrap gap-1">
            {pkg.validation.requiredMotions.map(m => (
              <span key={m} className="text-[10px] px-1.5 py-0.5 bg-purple-900/40 text-purple-300 rounded">
                {m}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Download Button */}
      <div className="p-3 bg-gray-800 border-t border-gray-700">
        <button
          onClick={handleDownload}
          disabled={!validationPassed}
          className={`w-full py-2.5 text-sm font-bold rounded transition-colors ${
            validationPassed
              ? 'bg-green-600 hover:bg-green-500 text-white cursor-pointer'
              : 'bg-gray-600 text-gray-400 cursor-not-allowed'
          }`}
        >
          {validationPassed ? `İndir (${pkg.game.slug}.albago-game.json)` : 'Validasyon Bekleniyor'}
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify**

Run:
```bash
cd C:/Users/user/Desktop/AlbaPa && npx tsc --noEmit
```
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: add PackagePanel with JSON viewer, validation checklist, and download"
```

---

### Task 10: Motion Classifier (Landmark → Motion)

**Files:**
- Create: `src/lib/motion-classifier.ts`

- [ ] **Step 1: Write motion classifier**

Write `C:\Users\user\Desktop\AlbaPa\src\lib\motion-classifier.ts`:

```typescript
import type { Motion } from './types';

// MediaPipe Pose landmark indices
const LANDMARKS = {
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
  NOSE: 0,
};

interface Landmark {
  x: number;
  y: number;
  z: number;
  visibility: number;
}

export interface MotionResult {
  motion: Motion | null;
  confidence: number;
  details: string;
}

// History buffer for stabilizing detection
const HISTORY_SIZE = 5;
const detectionHistory: MotionResult[] = [];

function getLandmark(lm: Landmark[], idx: number): Landmark | null {
  if (!lm[idx] || lm[idx].visibility < 0.5) return null;
  return lm[idx];
}

function angleBetween(a: Landmark, b: Landmark, c: Landmark): number {
  const ab = Math.atan2(b.y - a.y, b.x - a.x);
  const bc = Math.atan2(c.y - b.y, c.x - b.x);
  let angle = Math.abs(ab - bc) * (180 / Math.PI);
  if (angle > 180) angle = 360 - angle;
  return angle;
}

export function classifyMotion(landmarks: Landmark[] | null): MotionResult {
  if (!landmarks || landmarks.length < 25) {
    return { motion: 'USER_OUT_OF_FRAME', confidence: 1.0, details: 'Vücut algılanamadı' };
  }

  // Check key landmarks
  const leftHip = getLandmark(landmarks, LANDMARKS.LEFT_HIP);
  const rightHip = getLandmark(landmarks, LANDMARKS.RIGHT_HIP);
  const leftKnee = getLandmark(landmarks, LANDMARKS.LEFT_KNEE);
  const rightKnee = getLandmark(landmarks, LANDMARKS.RIGHT_KNEE);
  const leftAnkle = getLandmark(landmarks, LANDMARKS.LEFT_ANKLE);
  const rightAnkle = getLandmark(landmarks, LANDMARKS.RIGHT_ANKLE);
  const leftShoulder = getLandmark(landmarks, LANDMARKS.LEFT_SHOULDER);
  const rightShoulder = getLandmark(landmarks, LANDMARKS.RIGHT_SHOULDER);
  const leftWrist = getLandmark(landmarks, LANDMARKS.LEFT_WRIST);
  const rightWrist = getLandmark(landmarks, LANDMARKS.RIGHT_WRIST);
  const leftElbow = getLandmark(landmarks, LANDMARKS.LEFT_ELBOW);
  const rightElbow = getLandmark(landmarks, LANDMARKS.RIGHT_ELBOW);

  if (!leftHip || !rightHip || !leftKnee || !rightKnee || !leftShoulder || !rightShoulder) {
    return { motion: 'USER_OUT_OF_FRAME', confidence: 0.8, details: 'Kritik landmark eksik' };
  }

  // Hip center height (average of left and right hip Y)
  const hipY = (leftHip.y + rightHip.y) / 2;
  const kneeY = (leftKnee.y + rightKnee.y) / 2;
  const shoulderY = (leftShoulder.y + rightShoulder.y) / 2;
  const ankleY = leftAnkle && rightAnkle ? (leftAnkle.y + rightAnkle.y) / 2 : null;

  // Body height (shoulder to ankle)
  const bodyHeight = ankleY ? Math.abs(shoulderY - ankleY) : Math.abs(shoulderY - kneeY);

  // ---- SQUAT Detection ----
  // Hip drops significantly below normal standing position (knees bend)
  const hipToKnee = Math.abs(hipY - kneeY);
  const hipDropRatio = hipY / kneeY; // > 1 when hips are below knees (squat position)

  if (hipDropRatio > 0.85 && hipToKnee < bodyHeight * 0.25) {
    const leftKneeAngle = leftAnkle ? angleBetween(leftHip, leftKnee, leftAnkle) : null;
    const rightKneeAngle = rightAnkle ? angleBetween(rightHip, rightKnee, rightAnkle) : null;
    const avgKneeAngle = (leftKneeAngle || rightKneeAngle || 0);

    if (avgKneeAngle < 100 || (leftKneeAngle && leftKneeAngle < 100) || (rightKneeAngle && rightKneeAngle < 100)) {
      const result: MotionResult = {
        motion: 'SQUAT',
        confidence: Math.min(0.95, 1 - hipToKnee / bodyHeight),
        details: `Squat algılandı (diz açısı: ${avgKneeAngle.toFixed(0)}°)`,
      };
      updateHistory(result);
      return getStableResult();
    }
  }

  // ---- PLANK_HOLD Detection ----
  // Shoulder, elbow, wrist vertical alignment; hips level with shoulders
  if (leftWrist && rightWrist && leftElbow && rightElbow) {
    const shoulderWristY = Math.abs(shoulderY - (leftWrist.y + rightWrist.y) / 2);
    const hipShoulderY = Math.abs(hipY - shoulderY);
    const isHorizontal = shoulderWristY < bodyHeight * 0.15 && hipShoulderY < bodyHeight * 0.15;

    if (isHorizontal && hipDropRatio < 0.5) {
      const result: MotionResult = {
        motion: 'PLANK_HOLD',
        confidence: 0.85,
        details: 'Plank pozisyonu algılandı',
      };
      updateHistory(result);
      return getStableResult();
    }
  }

  // ---- JUMPING_JACK Detection ----
  // Arms up (wrists above shoulders) + legs apart (ankles wider than hips)
  if (leftWrist && rightWrist && leftAnkle && rightAnkle) {
    const wristsUp = leftWrist.y < shoulderY && rightWrist.y < shoulderY;
    const wristsUpScore = wristsUp ? 1 : (leftWrist.y < shoulderY || rightWrist.y < shoulderY ? 0.5 : 0);

    const hipWidth = Math.abs(leftHip.x - rightHip.x);
    const ankleWidth = Math.abs(leftAnkle.x - rightAnkle.x);
    const legsApart = ankleWidth > hipWidth * 1.5;
    const legsApartScore = legsApart ? 1 : (ankleWidth > hipWidth * 1.2 ? 0.5 : 0);

    const jjScore = wristsUpScore * 0.5 + legsApartScore * 0.5;

    if (jjScore > 0.6) {
      const result: MotionResult = {
        motion: 'JUMPING_JACK',
        confidence: jjScore,
        details: `Jumping Jack (kollar: ${wristsUpScore > 0.5 ? 'yukarı' : 'orta'}, bacaklar: ${legsApartScore > 0.5 ? 'açık' : 'orta'})`,
      };
      updateHistory(result);
      return getStableResult();
    }
  }

  // ---- LEFT_HAND_HIT Detection ----
  // Left wrist moves rapidly to the right (punching motion)
  if (leftWrist && leftElbow && leftShoulder) {
    const wristForward = leftWrist.x > leftShoulder.x + bodyHeight * 0.1;
    const elbowExtended = angleBetween(leftShoulder, leftElbow, leftWrist) > 140;

    if (wristForward && elbowExtended) {
      const result: MotionResult = {
        motion: 'LEFT_HAND_HIT',
        confidence: 0.8,
        details: 'Sol el vuruşu algılandı',
      };
      updateHistory(result);
      return getStableResult();
    }
  }

  // ---- RIGHT_HAND_HIT Detection ----
  if (rightWrist && rightElbow && rightShoulder) {
    const wristForward = rightWrist.x < rightShoulder.x - bodyHeight * 0.1;
    const elbowExtended = angleBetween(rightShoulder, rightElbow, rightWrist) > 140;

    if (wristForward && elbowExtended) {
      const result: MotionResult = {
        motion: 'RIGHT_HAND_HIT',
        confidence: 0.8,
        details: 'Sağ el vuruşu algılandı',
      };
      updateHistory(result);
      return getStableResult();
    }
  }

  // ---- JUMP_ROPE Detection ----
  // Small vertical oscillation of ankles + circular wrist motion
  if (leftAnkle && rightAnkle && leftWrist && rightWrist) {
    const ankleOscillation = Math.abs(leftAnkle.y - rightAnkle.y);
    const wristClose = Math.abs(leftWrist.y - rightWrist.y) < bodyHeight * 0.2;

    if (ankleOscillation < bodyHeight * 0.05 && wristClose) {
      const result: MotionResult = {
        motion: 'JUMP_ROPE',
        confidence: 0.6,
        details: 'İp atlama benzeri hareket',
      };
      updateHistory(result);
      return getStableResult();
    }
  }

  // ---- BAD_FORM Detection ----
  // Irregular posture, asymmetric or unstable
  const leftRightAsymmetry = Math.abs(leftShoulder.y - rightShoulder.y) / bodyHeight;
  if (leftRightAsymmetry > 0.3) {
    const result: MotionResult = {
      motion: 'BAD_FORM',
      confidence: 0.7,
      details: 'Kötü form (asimetrik duruş)',
    };
    updateHistory(result);
    return getStableResult();
  }

  // No specific motion detected
  return { motion: null, confidence: 0, details: 'Hareket algılanmadı' };
}

function updateHistory(result: MotionResult) {
  detectionHistory.push(result);
  if (detectionHistory.length > HISTORY_SIZE) {
    detectionHistory.shift();
  }
}

function getStableResult(): MotionResult {
  if (detectionHistory.length < 2) return detectionHistory[detectionHistory.length - 1];

  // Count most frequent motion in history
  const counts: Record<string, number> = {};
  for (const r of detectionHistory) {
    const key = r.motion || 'none';
    counts[key] = (counts[key] || 0) + 1;
  }

  let maxKey = '';
  let maxCount = 0;
  for (const [k, c] of Object.entries(counts)) {
    if (c > maxCount) { maxKey = k; maxCount = c; }
  }

  const confidence = maxCount / detectionHistory.length;
  const latest = detectionHistory[detectionHistory.length - 1];

  return {
    motion: maxKey === 'none' ? null : (maxKey as Motion),
    confidence,
    details: latest.details,
  };
}

export function resetHistory() {
  detectionHistory.length = 0;
}
```

- [ ] **Step 2: Verify**

Run:
```bash
cd C:/Users/user/Desktop/AlbaPa && npx tsc --noEmit
```
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: add motion classifier for 8 supported movements via MediaPipe landmarks"
```

---

### Task 11: Game Simulator Engine

**Files:**
- Create: `src/lib/game-simulator.ts`

- [ ] **Step 1: Write game simulator**

Write `C:\Users\user\Desktop\AlbaPa\src\lib\game-simulator.ts`:

```typescript
import type { AlbaGoGamePackage, Motion, TestPhase } from './types';
import { classifyMotion, type MotionResult } from './motion-classifier';

export interface SimState {
  phase: TestPhase;
  score: number;
  combo: number;
  maxCombo: number;
  countdownValue: number;
  elapsedMs: number;
  detectedMotion: Motion | null;
  bodyInFrame: boolean;
  bodyStableMs: number;
  currentCommandIndex: number;
  currentStepIndex: number;
  stepElapsedMs: number;
  targetsHit: number;
  targetsMissed: number;
  summary: string | null;
  lastEvent: string;
}

export function createSimState(): SimState {
  return {
    phase: 'IDLE',
    score: 0,
    combo: 0,
    maxCombo: 0,
    countdownValue: 3,
    elapsedMs: 0,
    detectedMotion: null,
    bodyInFrame: false,
    bodyStableMs: 0,
    currentCommandIndex: 0,
    currentStepIndex: 0,
    stepElapsedMs: 0,
    targetsHit: 0,
    targetsMissed: 0,
    summary: null,
    lastEvent: '',
  };
}

export function tickSimulation(
  state: SimState,
  motionResult: MotionResult,
  pkg: AlbaGoGamePackage,
  deltaMs: number
): SimState {
  const next = { ...state };
  next.elapsedMs += deltaMs;
  next.detectedMotion = motionResult.motion;

  // Check body in frame
  const wasBodyInFrame = next.bodyInFrame;
  next.bodyInFrame = motionResult.motion !== 'USER_OUT_OF_FRAME';

  // Phase transitions
  switch (next.phase) {
    case 'IDLE':
      if (next.bodyInFrame) {
        next.phase = 'BODY_CHECK';
        next.bodyStableMs = 0;
        next.lastEvent = 'Vücut algılandı, stabilize ediliyor...';
      }
      break;

    case 'BODY_CHECK':
      if (!next.bodyInFrame) {
        next.phase = 'BODY_LOST';
        next.bodyStableMs = 0;
        next.lastEvent = 'Vücut kadrajdan çıktı!';
        break;
      }
      next.bodyStableMs += deltaMs;
      const requiredStable = pkg.startGate?.stableBodyMs || 1200;
      if (next.bodyStableMs >= requiredStable) {
        next.phase = 'COUNTDOWN';
        next.countdownValue = pkg.startGate?.countdownSec || 3;
        next.lastEvent = `Geri sayım başlıyor: ${next.countdownValue}`;
      }
      break;

    case 'BODY_LOST':
      if (next.bodyInFrame) {
        next.phase = 'BODY_CHECK';
        next.bodyStableMs = 0;
        next.lastEvent = 'Vücut tekrar algılandı.';
      }
      break;

    case 'COUNTDOWN':
      if (!next.bodyInFrame && pkg.startGate?.resetCountdownOnBodyLost) {
        next.phase = 'BODY_LOST';
        next.lastEvent = 'Vücut kadrajdan çıktı, geri sayım sıfırlandı!';
        break;
      }
      // Decrement countdown
      const prevCountdown = next.countdownValue;
      next.countdownValue = Math.max(0, (pkg.startGate?.countdownSec || 3) - Math.floor(next.elapsedMs / 1000) + Math.floor((next.elapsedMs - deltaMs) / 1000) > 0
        ? prevCountdown
        : prevCountdown - deltaMs / 1000);
      // Simpler approach: countdown based on bodyStableMs
      const stableDelta = next.elapsedMs - (requiredStable || 1200);
      next.countdownValue = Math.max(0, Math.ceil((pkg.startGate?.countdownSec || 3) - stableDelta / 1000));

      if (next.countdownValue <= 0) {
        next.phase = 'PLAYING';
        next.lastEvent = 'OYUN BAŞLADI!';
      } else if (next.countdownValue < prevCountdown - 0.5) {
        next.lastEvent = `${Math.ceil(next.countdownValue)}`;
      }
      break;

    case 'PLAYING':
      if (!next.bodyInFrame) {
        next.lastEvent = 'Vücut kadrajdan çıktı!';
        if (pkg.game?.cameraRequirement !== 'NONE') {
          next.bodyInFrame = false;
        }
      }

      // Process motion based on template
      if (motionResult.motion && motionResult.confidence > 0.6) {
        processMotion(next, motionResult, pkg);
      }
      break;

    case 'COMPLETE':
      // Game finished
      break;
  }

  // Check duration
  if (next.phase === 'PLAYING' && next.elapsedMs >= pkg.game.durationSec * 1000) {
    next.phase = 'COMPLETE';
    next.summary = `Oyun bitti! Skor: ${next.score}, Combo: ${next.maxCombo}`;
    next.lastEvent = next.summary;
  }

  return next;
}

function processMotion(state: SimState, motionResult: MotionResult, pkg: AlbaGoGamePackage) {
  const motion = motionResult.motion!;
  const template = pkg.game.template;

  if (template === 'FRUIT_SLASH' || template === 'DODGE_RUN') {
    const bindings = pkg.rules.motionBindings || [];

    for (const binding of bindings) {
      if (binding.motion === motion) {
        switch (binding.action) {
          case 'SLASH_TARGET':
          case 'HIT_BONUS':
            state.score += pkg.scoring.baseCorrect;
            state.combo++;
            state.maxCombo = Math.max(state.maxCombo, state.combo);
            state.targetsHit++;
            if (state.combo > 1) {
              state.score += pkg.scoring.comboBonus * Math.min(state.combo, pkg.scoring.maxCombo);
            }
            state.lastEvent = `${motion} → ${binding.action} (+${pkg.scoring.baseCorrect})`;
            break;
          case 'PENALTY':
            state.score = Math.max(0, state.score + pkg.scoring.badFormPenalty);
            state.combo = 0;
            state.lastEvent = `${motion} → CEZA (${pkg.scoring.badFormPenalty})`;
            break;
          case 'DODGE_LOW':
          case 'DODGE_WIDE':
            state.score += pkg.scoring.baseCorrect;
            state.combo++;
            state.maxCombo = Math.max(state.maxCombo, state.combo);
            state.lastEvent = `${motion} → ${binding.action} (+${pkg.scoring.baseCorrect})`;
            break;
          case 'SCORE':
            state.score += pkg.scoring.baseCorrect;
            state.combo++;
            state.maxCombo = Math.max(state.maxCombo, state.combo);
            state.lastEvent = `${motion} → Skor (+${pkg.scoring.baseCorrect})`;
            break;
        }
        break;
      }
    }

    // BAD_FORM penalty
    if (motion === 'BAD_FORM') {
      state.score = Math.max(0, state.score + pkg.scoring.badFormPenalty);
      state.combo = 0;
      state.lastEvent = `Kötü form! (${pkg.scoring.badFormPenalty})`;
    }
  }

  if (template === 'SCENE_PLAY') {
    const commands = pkg.rules.commands || [];
    if (commands.length > 0) {
      const current = commands[state.currentCommandIndex % commands.length];

      if (motion === current.expectedMotion || (current.expectedMotion === 'STAND' && motion === null)) {
        state.score += current.successScore;
        state.combo++;
        state.maxCombo = Math.max(state.maxCombo, state.combo);
        state.currentCommandIndex++;
        state.lastEvent = `Doğru! "${current.prompt}" → +${current.successScore}`;
      } else if (motion !== 'USER_OUT_OF_FRAME') {
        state.score = Math.max(0, state.score + current.failPenalty);
        state.combo = 0;
        state.currentCommandIndex++;
        state.lastEvent = `Yanlış! "${current.prompt}" bekleniyordu → ${current.failPenalty}`;
      }
    }
  }

  if (template === 'FIT_CHALLENGE') {
    const steps = pkg.rules.steps || [];
    if (steps.length > 0 && state.currentStepIndex < steps.length) {
      const current = steps[state.currentStepIndex];
      state.stepElapsedMs += 33; // approximate frame time

      if (motion === current.motion) {
        state.score += pkg.scoring.baseCorrect;
        state.combo++;
        state.maxCombo = Math.max(state.maxCombo, state.combo);
        state.lastEvent = `${current.title} → +${pkg.scoring.baseCorrect}`;
      }

      if (state.stepElapsedMs >= current.durationSec * 1000) {
        state.currentStepIndex++;
        state.stepElapsedMs = 0;
        if (state.currentStepIndex >= steps.length) {
          state.phase = 'COMPLETE';
          state.summary = `Tüm egzersizler tamamlandı! Skor: ${state.score}`;
          state.lastEvent = state.summary;
        } else {
          state.lastEvent = `Sıradaki: ${steps[state.currentStepIndex].title}`;
        }
      }
    }
  }
}
```

- [ ] **Step 2: Verify**

Run:
```bash
cd C:/Users/user/Desktop/AlbaPa && npx tsc --noEmit
```
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: add game simulator engine for all 4 templates"
```

---

### Task 12: Custom Hooks (Camera, Motion Detection, Game Session)

**Files:**
- Create: `src/hooks/useCamera.ts`
- Create: `src/hooks/useMotionDetection.ts`
- Create: `src/hooks/useGameSession.ts`

- [ ] **Step 1: Write useCamera hook**

Write `C:\Users\user\Desktop\AlbaPa\src\hooks\useCamera.ts`:

```typescript
'use client';

import { useState, useRef, useCallback } from 'react';

interface UseCameraReturn {
  stream: MediaStream | null;
  error: string | null;
  startCamera: () => Promise<void>;
  stopCamera: () => void;
  videoRef: React.RefObject<HTMLVideoElement | null>;
}

export function useCamera(): UseCameraReturn {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startCamera = useCallback(async () => {
    try {
      setError(null);
      const s = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
        audio: false,
      });
      streamRef.current = s;
      setStream(s);

      if (videoRef.current) {
        videoRef.current.srcObject = s;
        await videoRef.current.play();
      }
    } catch (err: any) {
      setError(`Kamera erişimi reddedildi: ${err.message}`);
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
      setStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  return { stream, error, startCamera, stopCamera, videoRef };
}
```

- [ ] **Step 2: Write useMotionDetection hook**

Write `C:\Users\user\Desktop\AlbaPa\src\hooks\useMotionDetection.ts`:

```typescript
'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { Pose, type Results } from '@mediapipe/pose';
import { classifyMotion, resetHistory, type MotionResult } from '@/lib/motion-classifier';

interface UseMotionDetectionReturn {
  motionResult: MotionResult;
  landmarks: any[] | null;
  poseRef: React.MutableRefObject<any>;
  isLoaded: boolean;
  loadError: string | null;
}

export function useMotionDetection(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  enabled: boolean
): UseMotionDetectionReturn {
  const [motionResult, setMotionResult] = useState<MotionResult>({
    motion: null, confidence: 0, details: '',
  });
  const [landmarks, setLandmarks] = useState<any[] | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const poseRef = useRef<any>(null);
  const animFrameRef = useRef<number>(0);

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;

    const initPose = async () => {
      try {
        const pose = new Pose({
          locateFile: (file: string) =>
            `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`,
        });

        pose.setOptions({
          modelComplexity: 1,
          smoothLandmarks: true,
          enableSegmentation: false,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });

        pose.onResults((results: Results) => {
          if (cancelled) return;

          const lm = results.poseLandmarks;
          if (lm && lm.length >= 25) {
            setLandmarks(lm);
            const result = classifyMotion(lm as any);
            setMotionResult(result);
          } else {
            setLandmarks(null);
            setMotionResult({
              motion: 'USER_OUT_OF_FRAME',
              confidence: 1.0,
              details: 'Vücut algılanamadı',
            });
          }
        });

        await pose.initialize();
        poseRef.current = pose;
        if (!cancelled) {
          setIsLoaded(true);
          setLoadError(null);
        }
      } catch (err: any) {
        if (!cancelled) {
          setLoadError(`MediaPipe yüklenemedi: ${err.message}`);
        }
      }
    };

    initPose();

    return () => {
      cancelled = true;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (poseRef.current) {
        poseRef.current.close();
        poseRef.current = null;
      }
      resetHistory();
    };
  }, [enabled]);

  // Process frames
  useEffect(() => {
    if (!enabled || !poseRef.current || !isLoaded) return;

    let running = true;

    const processFrame = async () => {
      if (!running) return;
      const video = videoRef.current;
      if (video && video.readyState >= 2 && poseRef.current) {
        try {
          await poseRef.current.send({ image: video });
        } catch {
          // ignore frame errors
        }
      }
      if (running) {
        animFrameRef.current = requestAnimationFrame(processFrame);
      }
    };

    processFrame();

    return () => {
      running = false;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [enabled, isLoaded, videoRef]);

  return { motionResult, landmarks, poseRef, isLoaded, loadError };
}
```

- [ ] **Step 3: Write useGameSession hook**

Write `C:\Users\user\Desktop\AlbaPa\src\hooks\useGameSession.ts`:

```typescript
'use client';

import { useState, useRef, useCallback } from 'react';
import type { AlbaGoGamePackage, ChatMessage, TestPhase, Checklist } from '@/lib/types';
import { validatePackage } from '@/lib/validator';
import { createSimState, tickSimulation, type SimState } from '@/lib/game-simulator';
import type { MotionResult } from '@/lib/motion-classifier';

interface UseGameSessionReturn {
  messages: ChatMessage[];
  currentPackage: AlbaGoGamePackage | null;
  checklist: Checklist;
  simState: SimState;
  testActive: boolean;
  loading: boolean;
  error: string | null;
  sendPrompt: (prompt: string) => Promise<void>;
  refinePackage: (feedback: string) => Promise<void>;
  startTest: (pkg: AlbaGoGamePackage) => void;
  stopTest: () => void;
  tickTest: (motionResult: MotionResult, deltaMs: number) => void;
}

let msgId = 0;

export function useGameSession(): UseGameSessionReturn {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentPackage, setCurrentPackage] = useState<AlbaGoGamePackage | null>(null);
  const [checklist, setChecklist] = useState<Checklist>([]);
  const [simState, setSimState] = useState<SimState>(createSimState());
  const [testActive, setTestActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pkgRef = useRef<AlbaGoGamePackage | null>(null);

  const addMessage = (role: 'user' | 'agent', content: string, pkg?: AlbaGoGamePackage) => {
    const msg: ChatMessage = {
      id: String(++msgId),
      role,
      content,
      timestamp: Date.now(),
      package: pkg,
    };
    setMessages(prev => [...prev, msg]);
  };

  const sendPrompt = useCallback(async (prompt: string) => {
    setLoading(true);
    setError(null);
    addMessage('user', prompt);

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });
      const data = await res.json();

      if (data.success && data.package) {
        const pkg = data.package as AlbaGoGamePackage;
        setCurrentPackage(pkg);
        pkgRef.current = pkg;

        const { checklist: cl } = validatePackage(pkg);
        setChecklist(cl);

        const templateName = pkg.game.template;
        const summary = `✅ **${pkg.game.title}** paketi üretildi!\n\nTemplate: **${templateName}**\nKategori: **${pkg.game.category}**\nSüre: **${pkg.game.durationSec}s**\nHareketler: ${pkg.validation.requiredMotions.join(', ')}\n\nValidasyon: ${cl.filter(c => c.passed).length}/${cl.length} geçti.\n\nPaketi canlı test etmek için butona tıkla.`;

        addMessage('agent', summary, pkg);
      } else {
        const errorMsg = `❌ Paket üretilemedi: ${data.error || 'Bilinmeyen hata'}`;
        const suggestion = data.suggestion ? `\n\nÖneri: ${data.suggestion}` : '';
        addMessage('agent', errorMsg + suggestion);
        setError(data.error);
      }
    } catch (err: any) {
      addMessage('agent', `❌ Bağlantı hatası: ${err.message}`);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const refinePackage = useCallback(async (feedback: string) => {
    if (!currentPackage) return;
    setLoading(true);
    setError(null);
    addMessage('user', `Düzeltme: ${feedback}`);

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'refine',
          currentPackage,
          feedback,
        }),
      });
      const data = await res.json();

      if (data.success && data.package) {
        const pkg = data.package as AlbaGoGamePackage;
        setCurrentPackage(pkg);
        pkgRef.current = pkg;

        const { checklist: cl } = validatePackage(pkg);
        setChecklist(cl);

        addMessage('agent', `✅ Paket güncellendi: **${pkg.game.title}**\nValidasyon: ${cl.filter(c => c.passed).length}/${cl.length} geçti.`, pkg);
      } else {
        addMessage('agent', `❌ Düzeltme başarısız: ${data.error || 'Bilinmeyen hata'}`);
      }
    } catch (err: any) {
      addMessage('agent', `❌ Bağlantı hatası: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, [currentPackage]);

  const startTest = useCallback((pkg: AlbaGoGamePackage) => {
    setSimState(createSimState());
    setTestActive(true);
    addMessage('agent', `🎥 Kamera testi başlatılıyor... Kamera izni verin ve tüm vücudunuzu kadraja alın.`);
  }, []);

  const stopTest = useCallback(() => {
    setTestActive(false);
    const state = simState;
    const summary = state.summary || `Test sonlandı. Skor: ${state.score}`;
    addMessage('agent', `🛑 Test durduruldu.\n${summary}`);
  }, [simState]);

  const tickTest = useCallback((motionResult: MotionResult, deltaMs: number) => {
    if (!testActive || !pkgRef.current) return;
    setSimState(prev => tickSimulation(prev, motionResult, pkgRef.current!, deltaMs));
  }, [testActive]);

  return {
    messages,
    currentPackage,
    checklist,
    simState,
    testActive,
    loading,
    error,
    sendPrompt,
    refinePackage,
    startTest,
    stopTest,
    tickTest,
  };
}
```

- [ ] **Step 4: Verify**

Run:
```bash
cd C:/Users/user/Desktop/AlbaPa && npx tsc --noEmit
```
Expected: No errors.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add custom hooks for camera, motion detection, and game session"
```

---

### Task 13: Test Panel Component (Camera + Motion + Sim)

**Files:**
- Create: `src/components/TestPanel.tsx`
- Create: `src/components/MotionOverlay.tsx`
- Create: `src/components/ScoreDisplay.tsx`

- [ ] **Step 1: Write MotionOverlay**

Write `C:\Users\user\Desktop\AlbaPa\src\components\MotionOverlay.tsx`:

```typescript
'use client';

import { useEffect, useRef } from 'react';

interface MotionOverlayProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  landmarks: any[] | null;
  width: number;
  height: number;
}

const CONNECTIONS = [
  [11, 12], [11, 23], [12, 24], [23, 24],
  [11, 13], [13, 15], [12, 14], [14, 16],
  [23, 25], [25, 27], [24, 26], [26, 28],
];

export default function MotionOverlay({ videoRef, landmarks, width, height }: MotionOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !landmarks) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);

    // Draw connections
    ctx.strokeStyle = 'rgba(0, 255, 100, 0.6)';
    ctx.lineWidth = 2;
    for (const [i, j] of CONNECTIONS) {
      if (landmarks[i] && landmarks[j]) {
        ctx.beginPath();
        ctx.moveTo(landmarks[i].x * width, landmarks[i].y * height);
        ctx.lineTo(landmarks[j].x * width, landmarks[j].y * height);
        ctx.stroke();
      }
    }

    // Draw landmarks
    ctx.fillStyle = 'rgba(0, 255, 100, 0.8)';
    for (const lm of landmarks) {
      if (lm) {
        ctx.beginPath();
        ctx.arc(lm.x * width, lm.y * height, 4, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
  }, [landmarks, width, height]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="absolute top-0 left-0 z-10 pointer-events-none"
    />
  );
}
```

- [ ] **Step 2: Write ScoreDisplay**

Write `C:\Users\user\Desktop\AlbaPa\src\components\ScoreDisplay.tsx`:

```typescript
'use client';

import type { SimState } from '@/lib/game-simulator';

interface ScoreDisplayProps {
  state: SimState;
  durationSec: number;
}

export default function ScoreDisplay({ state, durationSec }: ScoreDisplayProps) {
  const elapsedSec = Math.floor(state.elapsedMs / 1000);
  const remaining = Math.max(0, durationSec - elapsedSec);

  const phaseLabel: Record<string, string> = {
    IDLE: 'Hazır',
    BODY_CHECK: 'Vücut Algılanıyor...',
    BODY_LOST: 'Kadrajdan Çıktınız!',
    COUNTDOWN: 'Geri Sayım',
    PLAYING: 'OYUNDA',
    COMPLETE: 'Tamamlandı!',
  };

  return (
    <div className="absolute top-2 left-2 right-2 z-20">
      {/* Status Bar */}
      <div className="flex items-center justify-between mb-2">
        <div className={`px-3 py-1 rounded-full text-xs font-bold ${
          state.phase === 'PLAYING' ? 'bg-green-600 text-white' :
          state.phase === 'COMPLETE' ? 'bg-blue-600 text-white' :
          state.phase === 'BODY_LOST' ? 'bg-red-600 text-white' :
          'bg-gray-800 text-gray-300'
        }`}>
          {phaseLabel[state.phase] || state.phase}
        </div>

        {state.phase === 'PLAYING' && (
          <div className="text-white font-mono text-sm bg-black/50 px-2 py-1 rounded">
            {remaining}s
          </div>
        )}
      </div>

      {/* Countdown Overlay */}
      {state.phase === 'COUNTDOWN' && (
        <div className="absolute inset-0 flex items-center justify-center z-30">
          <div className="text-8xl font-bold text-white animate-pulse drop-shadow-lg">
            {Math.ceil(state.countdownValue)}
          </div>
        </div>
      )}

      {/* Score */}
      {(state.phase === 'PLAYING' || state.phase === 'COMPLETE') && (
        <div className="flex items-center gap-4">
          <div className="bg-black/60 px-3 py-1.5 rounded">
            <span className="text-gray-400 text-[10px] block">SKOR</span>
            <span className="text-white font-bold text-xl">{state.score}</span>
          </div>
          <div className="bg-black/60 px-3 py-1.5 rounded">
            <span className="text-gray-400 text-[10px] block">COMBO</span>
            <span className="text-yellow-400 font-bold text-xl">x{state.combo}</span>
          </div>
          <div className="bg-black/60 px-3 py-1.5 rounded">
            <span className="text-gray-400 text-[10px] block">MAKS</span>
            <span className="text-purple-400 font-bold text-xl">x{state.maxCombo}</span>
          </div>
        </div>
      )}

      {/* Body-in-frame indicator */}
      <div className="absolute top-2 right-2">
        <div className={`w-3 h-3 rounded-full ${
          state.bodyInFrame ? 'bg-green-500' : 'bg-red-500'
        }`} />
      </div>

      {/* Last event */}
      {state.lastEvent && (
        <div className="absolute bottom-2 left-2 right-2 bg-black/70 text-white text-xs px-3 py-1.5 rounded text-center">
          {state.lastEvent}
        </div>
      )}

      {/* Complete summary */}
      {state.phase === 'COMPLETE' && state.summary && (
        <div className="absolute inset-0 flex items-center justify-center z-30 bg-black/60">
          <div className="bg-gray-800 p-6 rounded-xl text-center">
            <p className="text-2xl font-bold text-green-400 mb-2">Tamamlandı!</p>
            <p className="text-white text-lg">Skor: {state.score}</p>
            <p className="text-yellow-400">Maks Combo: x{state.maxCombo}</p>
            <p className="text-gray-400 text-sm mt-1">{state.summary}</p>
          </div>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Write TestPanel**

Write `C:\Users\user\Desktop\AlbaPa\src\components\TestPanel.tsx`:

```typescript
'use client';

import { useRef, useEffect } from 'react';
import { useCamera } from '@/hooks/useCamera';
import { useMotionDetection } from '@/hooks/useMotionDetection';
import MotionOverlay from './MotionOverlay';
import ScoreDisplay from './ScoreDisplay';
import type { AlbaGoGamePackage, Motion } from '@/lib/types';
import type { SimState } from '@/lib/game-simulator';
import type { MotionResult } from '@/lib/motion-classifier';

interface TestPanelProps {
  pkg: AlbaGoGamePackage | null;
  testActive: boolean;
  simState: SimState;
  onStartTest: () => void;
  onStopTest: () => void;
  onTick: (motionResult: MotionResult, deltaMs: number) => void;
}

export default function TestPanel({ pkg, testActive, simState, onStartTest, onStopTest, onTick }: TestPanelProps) {
  const { stream, error: camError, startCamera, stopCamera, videoRef } = useCamera();
  const { motionResult, landmarks, isLoaded, loadError } = useMotionDetection(videoRef, testActive);
  const lastTickRef = useRef<number>(0);

  // Game tick loop
  useEffect(() => {
    if (!testActive) return;

    let running = true;
    let frameId: number;

    const loop = (timestamp: number) => {
      if (!running) return;
      const delta = lastTickRef.current ? timestamp - lastTickRef.current : 33;
      lastTickRef.current = timestamp;
      onTick(motionResult, delta);
      frameId = requestAnimationFrame(loop);
    };

    frameId = requestAnimationFrame(loop);

    return () => {
      running = false;
      cancelAnimationFrame(frameId);
    };
  }, [testActive, motionResult, onTick]);

  const handleStart = async () => {
    await startCamera();
    onStartTest();
  };

  const handleStop = () => {
    stopCamera();
    onStopTest();
  };

  const motionLabel: Record<string, string> = {
    SQUAT: 'Squat',
    JUMPING_JACK: 'Jumping Jack',
    JUMP_ROPE: 'İp Atlama',
    PLANK_HOLD: 'Plank',
    LEFT_HAND_HIT: 'Sol Vuruş',
    RIGHT_HAND_HIT: 'Sağ Vuruş',
    BAD_FORM: 'Kötü Form',
    USER_OUT_OF_FRAME: 'Çerçeve Dışı',
  };

  return (
    <div className="flex flex-col h-full bg-gray-900">
      <div className="p-3 bg-gray-800 border-b border-gray-700 flex items-center justify-between">
        <h2 className="text-sm font-bold text-white uppercase tracking-wider">Canlı Test</h2>
        {pkg && (
          <span className="text-xs text-gray-400">{pkg.game.template}</span>
        )}
      </div>

      <div className="flex-1 relative bg-black overflow-hidden">
        {/* Video element (hidden, used by MediaPipe) */}
        <video
          ref={videoRef}
          className="absolute top-0 left-0 w-full h-full object-contain opacity-0"
          playsInline
          muted
        />

        {/* Camera feed display via canvas mirror */}
        {testActive && (
          <div className="absolute inset-0 flex items-center justify-center">
            {!isLoaded && !loadError && (
              <div className="text-gray-400 text-sm">
                <div className="animate-spin h-6 w-6 border-2 border-blue-500 border-t-transparent rounded-full mx-auto mb-2" />
                MediaPipe yükleniyor...
              </div>
            )}
            {loadError && (
              <div className="text-red-400 text-sm text-center p-4">{loadError}</div>
            )}
            {isLoaded && (
              <>
                <MotionOverlay
                  videoRef={videoRef}
                  landmarks={landmarks}
                  width={640}
                  height={480}
                />
                <ScoreDisplay state={simState} durationSec={pkg?.game.durationSec || 60} />
              </>
            )}
          </div>
        )}

        {!testActive && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center text-gray-500">
              <p className="text-4xl mb-3">📷</p>
              <p className="text-sm">Test başlatmak için önce bir paket üretin</p>
              <p className="text-xs text-gray-600 mt-1">ve sohbet panelindeki butona tıklayın</p>
            </div>
          </div>
        )}
      </div>

      {/* Motion indicator */}
      <div className="p-2 bg-gray-800 border-t border-gray-700">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] text-gray-400">Algılanan:</span>
            <span className={`ml-1 text-xs font-bold ${
              motionResult.motion ? 'text-green-400' : 'text-gray-500'
            }`}>
              {motionResult.motion ? motionLabel[motionResult.motion] || motionResult.motion : 'Yok'}
            </span>
            {motionResult.confidence > 0 && (
              <span className="text-[10px] text-gray-500 ml-1">
                (%{Math.round(motionResult.confidence * 100)})
              </span>
            )}
          </div>

          <div className="flex gap-2">
            {!testActive ? (
              <button
                onClick={handleStart}
                disabled={!pkg}
                className={`px-3 py-1 text-xs font-bold rounded transition-colors ${
                  pkg
                    ? 'bg-green-600 hover:bg-green-500 text-white cursor-pointer'
                    : 'bg-gray-600 text-gray-400 cursor-not-allowed'
                }`}
              >
                Testi Başlat
              </button>
            ) : (
              <button
                onClick={handleStop}
                className="px-3 py-1 text-xs font-bold rounded bg-red-600 hover:bg-red-500 text-white transition-colors"
              >
                Durdur
              </button>
            )}
          </div>
        </div>

        {(camError) && (
          <p className="text-red-400 text-[10px] mt-1">{camError}</p>
        )}
        {motionResult.details && testActive && (
          <p className="text-gray-500 text-[10px] mt-1">{motionResult.details}</p>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Verify**

Run:
```bash
cd C:/Users/user/Desktop/AlbaPa && npx tsc --noEmit
```
Expected: No errors.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add TestPanel with camera, MediaPipe overlay, and live scoring"
```

---

### Task 14: Main Page (3-Panel Layout)

**Files:**
- Create: `src/app/page.tsx`

- [ ] **Step 1: Write main page**

Write `C:\Users\user\Desktop\AlbaPa\src\app\page.tsx`:

```typescript
'use client';

import { useState } from 'react';
import ChatPanel from '@/components/ChatPanel';
import TestPanel from '@/components/TestPanel';
import PackagePanel from '@/components/PackagePanel';
import { useGameSession } from '@/hooks/useGameSession';

export default function Home() {
  const {
    messages,
    currentPackage,
    checklist,
    simState,
    testActive,
    loading,
    sendPrompt,
    refinePackage,
    startTest,
    stopTest,
    tickTest,
  } = useGameSession();

  const [packageDownloaded, setPackageDownloaded] = useState(false);

  const validationPassed = checklist.length > 0 && checklist.every(c => c.passed);

  const handleTest = (pkg: any) => {
    startTest(pkg);
  };

  const handleDownload = () => {
    setPackageDownloaded(true);
  };

  return (
    <div className="h-screen flex flex-col bg-gray-950 text-white">
      {/* Header */}
      <header className="bg-gray-900 border-b border-gray-700 px-4 py-2 flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-sm font-bold text-white">AlbaGo AI Game Builder</h1>
          <p className="text-[10px] text-gray-400">Deklaratif oyun paketi üretici + canlı test</p>
        </div>
        <div className="flex items-center gap-3">
          {currentPackage && (
            <span className="text-[10px] px-2 py-0.5 rounded bg-purple-900/40 text-purple-300">
              {currentPackage.game.template}
            </span>
          )}
          <span className={`w-2 h-2 rounded-full ${loading ? 'bg-yellow-400 animate-pulse' : 'bg-green-500'}`} />
        </div>
      </header>

      {/* 3-Panel Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Chat Panel */}
        <div className="w-[350px] flex-shrink-0">
          <ChatPanel
            messages={messages}
            onSend={sendPrompt}
            onRefine={refinePackage}
            onTest={handleTest}
            loading={loading}
            hasPackage={!!currentPackage}
          />
        </div>

        {/* Test Panel */}
        <div className="flex-1">
          <TestPanel
            pkg={currentPackage}
            testActive={testActive}
            simState={simState}
            onStartTest={() => currentPackage && startTest(currentPackage)}
            onStopTest={stopTest}
            onTick={tickTest}
          />
        </div>

        {/* Package Panel */}
        <div className="w-[300px] flex-shrink-0">
          <PackagePanel
            pkg={currentPackage}
            checklist={checklist}
            onDownload={handleDownload}
            validationPassed={validationPassed}
          />
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify**

Run:
```bash
cd C:/Users/user/Desktop/AlbaPa && npx tsc --noEmit
```
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: add 3-panel main layout with Chat, Test, and Package panels"
```

---

### Task 15: Integration Testing and Launch

**Files:**
- Modify: `src/app/layout.tsx` (if needed for metadata)

- [ ] **Step 1: Run full build**

Run:
```bash
cd C:/Users/user/Desktop/AlbaPa && npm run build
```
Expected: Build succeeds with no errors.

- [ ] **Step 2: Start dev server**

Run:
```bash
cd C:/Users/user/Desktop/AlbaPa && npm run dev
```
Expected: Dev server starts on localhost:3000.

- [ ] **Step 3: Test health endpoint**

Run (in another terminal):
```bash
curl -s http://localhost:3000/api/health
```
Expected: `{"status":"ok","anthropicConfigured":true,...}`

- [ ] **Step 4: Manual UI smoke test checklist**

Open `http://localhost:3000` and verify:
- [ ] 3 panels visible: Chat, Test, Package
- [ ] Chat panel shows empty state message
- [ ] Test panel shows "Test başlatmak için önce bir paket üretin"
- [ ] Package panel shows "Henüz paket üretilmedi"
- [ ] Header shows "AlbaGo AI Game Builder"

- [ ] **Step 5: End-to-end test (requires ANTHROPIC_API_KEY set)**

In Chat panel, enter: "Meyve kesme oyunu yap, jumping jack ile kesilsin, squat ile bonus gelsin"
- [ ] Loading spinner appears
- [ ] Agent response appears with game summary
- [ ] "Paketi Canlı Test Et" button appears
- [ ] Package panel shows full package with validation

- [ ] **Step 6: Final commit**

```bash
git add -A && git commit -m "feat: complete AI Game Builder Agent with live test capability"
```

---

## Summary

**Total tasks:** 15
**Files created:** 20+
**Templates supported:** SCENE_PLAY, FRUIT_SLASH, DODGE_RUN, FIT_CHALLENGE
**Motions detected:** 8 (SQUAT, JUMPING_JACK, JUMP_ROPE, PLANK_HOLD, LEFT_HAND_HIT, RIGHT_HAND_HIT, BAD_FORM, USER_OUT_OF_FRAME)
**Validation checks:** 18 (per spec Section 15)
