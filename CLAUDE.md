# AlbaPa — AlbaGo AI Game Builder

AI-powered declarative game package generator for the AlbaGo mobile platform. Users describe a game idea in natural language (Turkish), and the AI agent produces a JSON package the mobile runtime can execute. Built-in webcam-based motion testing validates the package live.

## Stack

- Next.js 14.2 (App Router), React 18, TypeScript 5, Tailwind CSS 3.4
- TensorFlow.js MoveNet (WASM backend) — pose detection via webcam
- DeepSeek V4 Pro API (OpenAI SDK) — game package generation
- No database — localStorage for session persistence

## Project boundaries

- **This project (AlbaPa):** The web-based AI Game Builder — chat interface, package generation, webcam motion testing. Works at `src/`.
- **Sibling project (AlbaGo):** The mobile runtime that executes game packages. Located at `C:\Users\user\Desktop\AlbaGo`. Read-only reference — never modify it.
- Builder produces `AlbaGoGamePackage` (internal format) and can export `GameDefinitionDto` (mobile runtime format).

## Architecture: Recipe Engine

Templates are NOT hardcoded. Each game type is a **recipe plugin** in `src/recipes/<name>/`. Core files (simulator, validator, agent, TestPanel) dispatch through the registry and never contain template-specific code.

### Adding a new game template

1. Create `src/recipes/<name>/` with 6 files following the fruit-slash pattern:
   - `index.ts` — calls `registerRecipe({...})`
   - `simulator.ts` — `create<Name>State()` + `<name>Tick(state, pkg, motion, deltaMs)`
   - `overlay.tsx` — React component, `'use client'`
   - `agent-prompt.ts` — example JSON + rules string for the AI agent
   - `validator.ts` — returns `ChecklistItem[]`
   - `mobile-format.ts` — converts to `GameDefinitionDto`
2. Add `import './<name>';` to `src/recipes/init.ts`
3. Add template entry to `src/lib/templates.ts`
4. Add template to the `Template` union type in `src/lib/types.ts` if new
5. **Zero changes** needed in: TestPanel, agent, validator, game-simulator

### Currently implemented recipes (8 of 10 planned)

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
| Program Flow | PROGRAM_FLOW | PROGRAM_FLOW, HYBRID_SCENE, etc. | FULL_BODY |

### Recipe Plugin Interface (`src/recipes/types.ts`)

```ts
interface RecipePlugin {
  kind: RecipeKind;
  templates: string[];           // which templates map to this recipe
  supportedMotions: string[];
  cameraRequirement: string;
  defaultOrientation: string;
  getAgentExample(): string;     // JSON for AI prompt
  getAgentRules(): string;       // rules for AI prompt
  fillDefaults(pkg: any): void;  // auto-fill missing fields
  validate(pkg: any): ChecklistItem[];
  createSimState(): Record<string, any>;  // recipe-specific state
  tick(state, pkg, motion, deltaMs): SimState;
  OverlayComponent: ComponentType | null;
  getOverlayProps(state, pkg): Record<string, any>;
  toMobileFormat(pkg: any): GameDefinitionDto;
}
```

### SimState — mutability note

`SimState = BaseSimState & Record<string, any>`. Recipe-specific fields live in the `Record<string, any>` extension. The engine initializes recipe state on PLAYING entry via `Object.assign(next, recipe.createSimState())`. Never access recipe-specific fields without checking they exist (use `|| []` for arrays).

## Content Generation Flow

1. User types game idea in chat → `ChatPanel` calls `onSend(prompt)`
2. `useGameSession.sendPrompt()` → `POST /api/generate` with prompt + optional existing package
3. API route calls `generateGamePackage()` or `refineGamePackage()` from `agent.ts`
4. `agent.ts` builds system prompt via `buildSystemPrompt()` from `agent-prompt-builder.ts`
5. Prompt builder iterates all registered recipes, concatenates their examples + rules
6. System prompt + user prompt sent to DeepSeek V4 Pro API
7. Response parsed: JSON extracted from markdown code blocks → validated → `fixPackage()` applied
8. `fixPackage()` calls `recipe.fillDefaults(pkg)` to fill missing template-specific fields
9. Package returned to frontend, displayed in ChatPanel + PackagePanel
10. User clicks "Paketi Canlı Test Et" → webcam starts → MoveNet detects poses → recipe sim runs

### AI agent key behaviors
- Always produces `AlbaGoGamePackage` JSON with `schemaVersion: "1.0"`, `packageType: "ALBAGO_GAME_PACKAGE"`
- Selects the most appropriate template from the 26 available ones
- Turkish language output
- `fixPackage()` post-processes: clamps scoring, fills missing test plans, fills template rules via recipe

## Validation System

- `validator.ts`: base validation (schema, URLs, scoring bounds, camera, etc.) — 19 base checks
- Recipe-specific checks delegated to `recipe.validate(pkg)` → added to checklist
- `ValidationChecklist.tsx` renders all checks with ✓/✗ indicators
- Package considered "valid" when all checklist items pass

## Motion Detection Pipeline

- `useCamera.ts`: getUserMedia → video element
- `useMotionDetection.ts`: loads MoveNet (WASM in Web Worker) → runs pose detection on video frames
- `motion-classifier.ts`: keypoints → Motion classification (SQUAT, JUMPING_JACK, PLANK_HOLD, etc.)
- Supported motions: SQUAT, JUMPING_JACK, JUMP_ROPE, PLANK_HOLD, LEFT_HAND_HIT, RIGHT_HAND_HIT, BOTH_HANDS_UP, BALANCE, POSE_STABLE, POSE_LOST, BAD_FORM, USER_OUT_OF_FRAME

## Key Files

| File | Role |
|------|------|
| `src/app/page.tsx` | 3-panel layout (Chat, Test, Package) |
| `src/components/ChatPanel.tsx` | Chat UI, session tabs, file upload |
| `src/components/TestPanel.tsx` | Webcam + MotionOverlay + ScoreDisplay + recipe overlay |
| `src/components/PackagePanel.tsx` | Package info, validation checklist, download |
| `src/hooks/useGameSession.ts` | Session state, localStorage, multi-tab, API calls |
| `src/lib/agent.ts` | DeepSeek API calls, package post-processing |
| `src/lib/agent-prompt-builder.ts` | Assembles system prompt from recipes |
| `src/lib/simulator-engine.ts` | Base phase machine + recipe dispatch |
| `src/lib/game-simulator.ts` | Thin re-export of simulator-engine |
| `src/lib/types.ts` | Core types, SimState, AlbaGoGamePackage |
| `src/lib/mobile-types.ts` | Synced from AlbaGo runtime (GameDefinitionDto, etc.) |
| `src/lib/templates.ts` | 26 template definitions + constants |
| `src/lib/validator.ts` | Package validation |
| `src/recipes/registry.ts` | Recipe registration + lookup |

## Commands

```bash
npx next dev -p 3002    # dev server
npx next build           # production build
npx tsc --noEmit         # type check (always run before committing)
```

## Gotchas

- Windows environment: PowerShell is the native shell. Use `PowerShell` tool for PS commands, `Bash` for POSIX. PS uses `$env:VAR`, backtick escape, `@'...'@` for multi-line strings.
- TypeScript `downlevelIteration`: Map iteration requires `Array.from(map.values())` not `[...map.values()]`.
- `SimState` recipe fields: recipe state is NOT available until PLAYING phase starts. The engine calls `recipe.createSimState()` on first PLAYING frame. In recipe simulators, always guard: `(next.activeTargets || []).filter(...)`.
- Git CRLF: Windows line endings cause `LF will be replaced by CRLF` warnings. Harmless but noisy.
- Port conflicts: before restarting dev server, kill the process on port 3002: `Get-NetTCPConnection -LocalPort 3002 | % { Stop-Process -Id $_.OwningProcess -Force }`.
- `favicon.ico` 500: next dev doesn't serve favicon by default. Ignore.
- Next.js stale chunks: after major changes, restart dev server to clear Next.js compilation cache (404s on `_next/static/chunks/...`).
