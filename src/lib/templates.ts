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
    supportedMotions: ['SQUAT', 'JUMPING_JACK', 'BAD_FORM', 'USER_OUT_OF_FRAME'],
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
