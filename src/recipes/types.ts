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
