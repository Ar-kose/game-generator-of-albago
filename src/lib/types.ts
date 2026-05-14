// ===== Enums =====
export type Template =
  | 'SCENE_PLAY' | 'FRUIT_SLASH' | 'DODGE_RUN' | 'FIT_CHALLENGE'
  | 'TARGET_HIT' | 'ENDLESS_RUNNER'
  | 'WHACK_A_MOLE' | 'POSE_CONTACT_TARGETS' | 'CAMERA_ARCADE_OVERLAY'
  | 'RHYTHM_MOTION' | 'POSE_HOLD' | 'REP_COUNTER'
  | 'MOTION_SEQUENCE' | 'INTERVAL_WORKOUT'
  | 'QUIZ' | 'FLASHCARD' | 'MEMORY_MATCH' | 'TRUE_FALSE' | 'MATCH_PAIRS'
  | 'REACTION' | 'CATCH_FALLING' | 'AVOID_OBSTACLE' | 'COLLECT_ITEMS'
  | 'PROGRAM_FLOW' | 'HYBRID_SCENE';
export type Category = 'FUN' | 'SPORT' | 'EDUCATION';
export type Orientation = 'PORTRAIT' | 'LANDSCAPE' | 'AUTO';
export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD' | 'CHALLENGE';
export type CameraRequirement = 'NONE' | 'UPPER_BODY' | 'FULL_BODY' | 'HAND_TARGET';
export type Motion =
  | 'SQUAT' | 'JUMPING_JACK' | 'JUMP_ROPE'
  | 'PLANK_HOLD' | 'LEFT_HAND_HIT' | 'RIGHT_HAND_HIT'
  | 'BOTH_HANDS_UP' | 'BALANCE' | 'POSE_STABLE' | 'POSE_LOST'
  | 'BAD_FORM' | 'USER_OUT_OF_FRAME';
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

// ===== Test Phase =====
export type TestPhase = 'IDLE' | 'BODY_CHECK' | 'COUNTDOWN' | 'PLAYING' | 'COMPLETE' | 'BODY_LOST';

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

// ===== SimState = BaseSimState + recipe extensions =====
export type SimState = BaseSimState & Record<string, any>;

// ===== Spawned Target (for FRUIT_SLASH / DODGE_RUN visuals) =====
export interface SpawnedTarget {
  id: number;
  key: string;
  label: string;
  role: 'PRIMARY_TARGET' | 'BONUS_TARGET' | 'OBSTACLE';
  x: number; // 0-100 percentage
  y: number; // 0-100 percentage
  spawnedAtMs: number;
  hit: boolean;
  hitAtMs: number;
  miss: boolean;
  lane?: number; // for DODGE_RUN
}

// ===== Validation Checklist Item =====
export interface ChecklistItem {
  key: string;
  label: string;
  passed: boolean;
}

export type Checklist = ChecklistItem[];
