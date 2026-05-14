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

const DEFAULT_FULL_BODY_MOTIONS: Motion[] = ['SQUAT', 'JUMPING_JACK', 'BAD_FORM', 'USER_OUT_OF_FRAME'];

function tpl(
  id: Template,
  name: string,
  description: string,
  categories: Category[],
  camera: CameraRequirement,
  orientation: Orientation,
  motions: Motion[],
  assets: ('cover' | 'background' | 'targets')[],
  bodyGate: boolean,
  minDur: number,
  maxDur: number,
  defDur: number,
): TemplateDefinition {
  return { id, name, description, suitableCategories: categories, requiredCamera: camera, defaultOrientation: orientation, supportedMotions: motions, requiredAssets: assets, bodyGateRequired: bodyGate, minDurationSec: minDur, maxDurationSec: maxDur, defaultDurationSec: defDur };
}

export const TEMPLATES: Record<Template, TemplateDefinition> = {
  // ── Camera-based motion games ──
  SCENE_PLAY: tpl('SCENE_PLAY', 'Komut Takip', 'Komutlara doğru hareketle cevap ver.', ['FUN', 'EDUCATION', 'SPORT'], 'FULL_BODY', 'PORTRAIT', ['SQUAT', 'JUMPING_JACK', 'BAD_FORM', 'USER_OUT_OF_FRAME'], ['cover'], true, 30, 120, 60),
  FRUIT_SLASH: tpl('FRUIT_SLASH', 'Meyve Kesme', 'Hareketlerle hedefleri topla.', ['FUN', 'SPORT'], 'HAND_TARGET', 'LANDSCAPE', ['JUMPING_JACK', 'SQUAT', 'LEFT_HAND_HIT', 'RIGHT_HAND_HIT', 'BAD_FORM', 'USER_OUT_OF_FRAME'], ['cover', 'background', 'targets'], true, 30, 120, 60),
  DODGE_RUN: tpl('DODGE_RUN', 'Engel Kaçış', 'Engellerden kaç, hareket et.', ['FUN', 'SPORT'], 'FULL_BODY', 'LANDSCAPE', ['SQUAT', 'JUMPING_JACK', 'BAD_FORM', 'USER_OUT_OF_FRAME'], ['cover', 'background'], true, 30, 120, 60),
  FIT_CHALLENGE: tpl('FIT_CHALLENGE', 'Spor Programı', 'Egzersizleri sırayla yap.', ['SPORT'], 'FULL_BODY', 'PORTRAIT', ['SQUAT', 'JUMPING_JACK', 'JUMP_ROPE', 'PLANK_HOLD', 'BAD_FORM', 'USER_OUT_OF_FRAME'], ['cover'], true, 30, 300, 90),
  REP_COUNTER: tpl('REP_COUNTER', 'Tekrar Sayıcı', 'Belirli bir hareketi tekrarla.', ['SPORT'], 'FULL_BODY', 'PORTRAIT', DEFAULT_FULL_BODY_MOTIONS, ['cover'], true, 15, 300, 60),
  INTERVAL_WORKOUT: tpl('INTERVAL_WORKOUT', 'Aralıklı Antrenman', 'Setler ve dinlenme aralıkları.', ['SPORT'], 'FULL_BODY', 'PORTRAIT', DEFAULT_FULL_BODY_MOTIONS, ['cover'], true, 30, 600, 120),
  POSE_HOLD: tpl('POSE_HOLD', 'Poz Tutma', 'Belirli bir pozu sabit tut.', ['SPORT'], 'FULL_BODY', 'PORTRAIT', ['PLANK_HOLD', 'BALANCE', 'POSE_STABLE', 'BAD_FORM', 'USER_OUT_OF_FRAME'], ['cover'], true, 10, 300, 45),
  MOTION_SEQUENCE: tpl('MOTION_SEQUENCE', 'Hareket Zinciri', 'Sıralı hareketleri takip et.', ['FUN', 'SPORT'], 'FULL_BODY', 'PORTRAIT', DEFAULT_FULL_BODY_MOTIONS, ['cover'], true, 30, 180, 60),
  RHYTHM_MOTION: tpl('RHYTHM_MOTION', 'Ritim Oyunu', 'Müzikle senkronize hareket et.', ['FUN', 'SPORT'], 'FULL_BODY', 'PORTRAIT', DEFAULT_FULL_BODY_MOTIONS, ['cover', 'background'], true, 30, 180, 90),

  // ── Hand tracking games ──
  TARGET_HIT: tpl('TARGET_HIT', 'Hedef Vurma', 'Ellerle hedeflere dokun.', ['FUN'], 'UPPER_BODY', 'LANDSCAPE', ['LEFT_HAND_HIT', 'RIGHT_HAND_HIT', 'BAD_FORM', 'USER_OUT_OF_FRAME'], ['cover', 'background', 'targets'], true, 15, 180, 60),
  WHACK_A_MOLE: tpl('WHACK_A_MOLE', 'Köstebek Vurma', 'Delikten çıkan hedeflere vur.', ['FUN'], 'UPPER_BODY', 'LANDSCAPE', ['LEFT_HAND_HIT', 'RIGHT_HAND_HIT', 'BAD_FORM', 'USER_OUT_OF_FRAME'], ['cover', 'background', 'targets'], true, 15, 180, 60),
  POSE_CONTACT_TARGETS: tpl('POSE_CONTACT_TARGETS', 'Poz Hedef Teması', 'Belirli pozla hedefe temas.', ['FUN', 'SPORT'], 'UPPER_BODY', 'LANDSCAPE', ['LEFT_HAND_HIT', 'RIGHT_HAND_HIT', 'SQUAT', 'JUMPING_JACK', 'BAD_FORM', 'USER_OUT_OF_FRAME'], ['cover', 'targets'], true, 15, 180, 60),
  CATCH_FALLING: tpl('CATCH_FALLING', 'Düşen Yakala', 'Düşen objeleri ellerle yakala.', ['FUN'], 'HAND_TARGET', 'LANDSCAPE', ['LEFT_HAND_HIT', 'RIGHT_HAND_HIT', 'BAD_FORM', 'USER_OUT_OF_FRAME'], ['cover', 'background', 'targets'], true, 15, 120, 45),

  // ── Runner / Arcade ──
  ENDLESS_RUNNER: tpl('ENDLESS_RUNNER', 'Sonsuz Koşu', 'Engelleri aş, koşmaya devam et.', ['FUN', 'SPORT'], 'FULL_BODY', 'LANDSCAPE', ['SQUAT', 'JUMPING_JACK', 'JUMP_ROPE', 'BAD_FORM', 'USER_OUT_OF_FRAME'], ['cover', 'background'], true, 30, 600, 120),
  AVOID_OBSTACLE: tpl('AVOID_OBSTACLE', 'Engelden Kaç', 'Tek engelden kaçış.', ['FUN'], 'FULL_BODY', 'LANDSCAPE', ['SQUAT', 'JUMPING_JACK', 'BAD_FORM', 'USER_OUT_OF_FRAME'], ['cover'], true, 15, 120, 60),
  CAMERA_ARCADE_OVERLAY: tpl('CAMERA_ARCADE_OVERLAY', 'Kamera Arcade', 'Kamera üstüne bindirme efekt.', ['FUN'], 'FULL_BODY', 'LANDSCAPE', DEFAULT_FULL_BODY_MOTIONS, ['cover', 'background'], true, 30, 180, 60),
  COLLECT_ITEMS: tpl('COLLECT_ITEMS', 'Eşya Toplama', 'Ekrandaki eşyaları topla.', ['FUN'], 'FULL_BODY', 'LANDSCAPE', DEFAULT_FULL_BODY_MOTIONS, ['cover', 'background', 'targets'], true, 15, 180, 60),

  // ── Education (no camera) ──
  QUIZ: tpl('QUIZ', 'Quiz', 'Çoktan seçmeli sorular.', ['EDUCATION'], 'NONE', 'PORTRAIT', [], ['cover'], false, 30, 600, 120),
  TRUE_FALSE: tpl('TRUE_FALSE', 'Doğru-Yanlış', 'İki seçenekli sorular.', ['EDUCATION'], 'NONE', 'PORTRAIT', [], ['cover'], false, 15, 300, 60),
  FLASHCARD: tpl('FLASHCARD', 'Kart Çevirme', 'Ön-arka kartlarla öğrenme.', ['EDUCATION'], 'NONE', 'PORTRAIT', [], ['cover'], false, 30, 600, 120),
  MEMORY_MATCH: tpl('MEMORY_MATCH', 'Hafıza Eşleştirme', 'Eşleşen çiftleri bul.', ['EDUCATION'], 'NONE', 'PORTRAIT', [], ['cover'], false, 30, 600, 120),
  MATCH_PAIRS: tpl('MATCH_PAIRS', 'Çift Eşleştirme', 'Eşleri bul, eşle.', ['EDUCATION'], 'NONE', 'PORTRAIT', [], ['cover'], false, 30, 600, 120),

  // ── Hybrid / Flow ──
  REACTION: tpl('REACTION', 'Refleks', 'Anlık komutlara hızlı tepki.', ['FUN'], 'FULL_BODY', 'PORTRAIT', DEFAULT_FULL_BODY_MOTIONS, ['cover'], true, 15, 60, 30),
  PROGRAM_FLOW: tpl('PROGRAM_FLOW', 'Program Akışı', 'Adım adım akış programı.', ['SPORT', 'EDUCATION'], 'FULL_BODY', 'PORTRAIT', DEFAULT_FULL_BODY_MOTIONS, ['cover'], true, 30, 900, 180),
  HYBRID_SCENE: tpl('HYBRID_SCENE', 'Hibrit Sahne', 'Birden fazla oyun tipini birleştir.', ['FUN', 'SPORT'], 'FULL_BODY', 'LANDSCAPE', DEFAULT_FULL_BODY_MOTIONS, ['cover', 'background'], true, 30, 600, 120),
};

export const VALID_MOTIONS: Motion[] = [
  'SQUAT', 'JUMPING_JACK', 'JUMP_ROPE', 'PLANK_HOLD',
  'LEFT_HAND_HIT', 'RIGHT_HAND_HIT', 'BOTH_HANDS_UP',
  'BALANCE', 'POSE_STABLE', 'POSE_LOST',
  'BAD_FORM', 'USER_OUT_OF_FRAME',
];

export const VALID_CATEGORIES = ['FUN', 'SPORT', 'EDUCATION'] as const;
export const VALID_ORIENTATIONS = ['PORTRAIT', 'LANDSCAPE', 'AUTO'] as const;
export const VALID_DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD', 'CHALLENGE'] as const;
export const VALID_CAMERA_REQUIREMENTS = ['NONE', 'UPPER_BODY', 'FULL_BODY', 'HAND_TARGET'] as const;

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
