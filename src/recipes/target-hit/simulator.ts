import type { SimState } from '@/lib/types';
import type { MotionResult } from '@/lib/motion-classifier';

interface TargetDef {
  targetId: string;
  label: string;
  x: number;
  y: number;
  radius: number;
  hitBy: string[];
  points: number;
}

interface ActiveTarget {
  id: number;
  targetDefIndex: number;
  targetId: string;
  label: string;
  x: number;
  y: number;
  radius: number;
  points: number;
  hitBy: string[];
  spawnedAtMs: number;
  hit: boolean;
  hitAtMs: number;
}

interface TargetHitExtension {
  activeTargets: ActiveTarget[];
  currentTargetIndex: number;
  lastSpawnMs: number;
  spawnQueue: number[];
}

const MOTION_TO_BODYPART: Record<string, string> = {
  LEFT_HAND_HIT: 'LEFT_WRIST',
  RIGHT_HAND_HIT: 'RIGHT_WRIST',
};

function shuffleArray(arr: number[]): number[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createTargetHitState(): Record<string, any> {
  return {
    activeTargets: [] as ActiveTarget[],
    currentTargetIndex: 0,
    lastSpawnMs: 0,
    spawnQueue: [] as number[],
  };
}

export function targetHitTick(
  state: SimState,
  pkg: any,
  motion: MotionResult,
  deltaMs: number,
): SimState {
  const next = { ...state } as SimState & TargetHitExtension;
  const targets: TargetDef[] = pkg.rules?.targets || [];
  const spawn = pkg.rules?.spawn || {};
  if (targets.length === 0) return next;

  const spawnMode = spawn.spawnMode || 'RANDOM';
  const intervalMs = spawn.intervalMs || 1500;
  const visibleMs = spawn.visibleMs || 2000;
  const maxActive = spawn.maxActiveTargets || 2;
  const now = next.phaseElapsedMs;

  // Initialize spawn queue for non-STATIC modes
  if (next.spawnQueue.length === 0 && spawnMode !== 'STATIC') {
    next.spawnQueue = shuffleArray(targets.map((_, i) => i));
    next.lastSpawnMs = now;
  }

  next.lastSpawnMs += deltaMs;

  // --- Spawn logic ---
  if (spawnMode === 'RANDOM') {
    const activeCount = next.activeTargets.filter(t => !t.hit).length;
    if (activeCount < maxActive && next.lastSpawnMs >= intervalMs) {
      next.lastSpawnMs = 0;
      if (next.spawnQueue.length === 0) {
        next.spawnQueue = shuffleArray(targets.map((_, i) => i));
      }
      const defIndex = next.spawnQueue.shift()!;
      const def = targets[defIndex];
      const newTarget: ActiveTarget = {
        id: Date.now() + Math.random(),
        targetDefIndex: defIndex,
        targetId: def.targetId,
        label: def.label || 'Hedef',
        x: def.x,
        y: def.y,
        radius: def.radius,
        points: def.points || 10,
        hitBy: def.hitBy || ['LEFT_WRIST', 'RIGHT_WRIST'],
        spawnedAtMs: now,
        hit: false,
        hitAtMs: 0,
      };
      next.activeTargets = [...next.activeTargets, newTarget];
      next.lastEvent = `Hedef belirdi: ${newTarget.label}`;
    }
  } else if (spawnMode === 'STATIC') {
    // All targets active simultaneously
    if (next.activeTargets.length === 0) {
      next.activeTargets = targets.map((def, i) => ({
        id: i,
        targetDefIndex: i,
        targetId: def.targetId,
        label: def.label || 'Hedef',
        x: def.x,
        y: def.y,
        radius: def.radius,
        points: def.points || 10,
        hitBy: def.hitBy || ['LEFT_WRIST', 'RIGHT_WRIST'],
        spawnedAtMs: now,
        hit: false,
        hitAtMs: 0,
      }));
    }
  } else if (spawnMode === 'SEQUENCE') {
    const activeCount = next.activeTargets.filter(t => !t.hit).length;
    if (activeCount === 0 && next.lastSpawnMs >= intervalMs) {
      next.lastSpawnMs = 0;
      if (next.currentTargetIndex >= targets.length) {
        next.currentTargetIndex = 0;
      }
      const defIndex = next.currentTargetIndex;
      const def = targets[defIndex];
      const newTarget: ActiveTarget = {
        id: Date.now() + Math.random(),
        targetDefIndex: defIndex,
        targetId: def.targetId,
        label: def.label || 'Hedef',
        x: def.x,
        y: def.y,
        radius: def.radius,
        points: def.points || 10,
        hitBy: def.hitBy || ['LEFT_WRIST', 'RIGHT_WRIST'],
        spawnedAtMs: now,
        hit: false,
        hitAtMs: 0,
      };
      next.activeTargets = [...next.activeTargets, newTarget];
      next.lastEvent = `Hedef belirdi: ${newTarget.label}`;
      next.currentTargetIndex = next.currentTargetIndex + 1;
    }
  }

  // --- Hit detection ---
  const currentMotion = (motion.motion || (next.bodyInFrame ? 'STAND' : null)) as string | null;
  if (motion.confidence > 0.5 && currentMotion) {
    const bodyPart = MOTION_TO_BODYPART[currentMotion] || currentMotion;
    const targetIdx = next.activeTargets.findIndex(
      t => !t.hit && t.hitBy.some((h: string) => h === bodyPart),
    );
    if (targetIdx >= 0) {
      const updated = [...next.activeTargets];
      const hitTarget = updated[targetIdx];
      updated[targetIdx] = { ...hitTarget, hit: true, hitAtMs: now };
      next.activeTargets = updated;
      next.score += hitTarget.points;
      next.combo++;
      next.maxCombo = Math.max(next.maxCombo, next.combo);
      next.lastEvent = `${hitTarget.label} vuruldu! +${hitTarget.points}`;
    }
  }

  // --- Timeout cleanup ---
  let missed = false;
  next.activeTargets = next.activeTargets.filter(t => {
    if (t.hit) {
      // Keep briefly for explosion animation
      return now - t.hitAtMs < 600;
    }
    if (spawnMode !== 'STATIC' && now - t.spawnedAtMs > visibleMs) {
      missed = true;
      return false;
    }
    return true;
  });

  if (missed) {
    next.combo = 0;
    next.lastEvent = 'Hedef kacirildi!';
  }

  return next;
}
