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
