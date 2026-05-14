import type { SimState } from '@/lib/types';
import type { SpawnedTarget } from '@/lib/types';
import type { MotionResult } from '@/lib/motion-classifier';

interface FruitSlashExtension {
  activeTargets: SpawnedTarget[];
  lastSpawnMs: number;
  targetIdCounter: number;
  lastProcessedMotion: string | null;
  lastProcessedMotionMs: number;
}

export function createFruitSlashState(): Record<string, any> {
  return {
    activeTargets: [] as SpawnedTarget[],
    lastSpawnMs: 0,
    targetIdCounter: 0,
    lastProcessedMotion: null,
    lastProcessedMotionMs: 0,
  };
}

export function fruitSlashTick(
  state: SimState,
  pkg: any,
  motion: MotionResult,
  deltaMs: number,
): SimState {
  const next = { ...state } as SimState & FruitSlashExtension;
  const spawn = pkg.rules?.spawn;
  if (!spawn) return next;

  const maxTargets = spawn.maxTargetsOnScreen || 3;
  const now = next.phaseElapsedMs;

  // Spawn primary targets
  next.lastSpawnMs += deltaMs;
  const interval = spawn.targetEveryMs || 1500;
  const activeCount = next.activeTargets.filter(t => !t.hit && !t.miss).length;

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
      spawnedAtMs: now,
      hit: false,
      hitAtMs: 0,
      miss: false,
    }];
    next.lastEvent = 'Hedef belirdi!';
  }

  // Bonus spawn (time-based cycle)
  const bonusInterval = spawn.bonusEveryMs || 7000;
  const bonusCycle = Math.floor(now / bonusInterval);
  const prevBonusCycle = Math.floor((now - deltaMs) / bonusInterval);
  if (bonusCycle > prevBonusCycle) {
    const hasActiveBonus = next.activeTargets.some(
      t => t.role === 'BONUS_TARGET' && !t.hit
    );
    if (!hasActiveBonus) {
      next.targetIdCounter++;
      const bonus = pkg.assets?.targets?.find((t: any) => t.role === 'BONUS_TARGET')
        || pkg.assets?.targets?.[1];
      if (bonus) {
        next.activeTargets = [...next.activeTargets, {
          id: next.targetIdCounter,
          key: bonus.key || 'bonus',
          label: bonus.label || 'Bonus',
          role: 'BONUS_TARGET' as const,
          x: 15 + Math.random() * 70,
          y: 15 + Math.random() * 70,
          spawnedAtMs: now,
          hit: false,
          hitAtMs: 0,
          miss: false,
        }];
        next.lastEvent = 'Bonus belirdi!';
      }
    }
  }

  // Process motion on change (debounce)
  const currentMotion = (motion.motion || (next.bodyInFrame ? 'STAND' : null)) as string | null;
  if (motion.confidence > 0.5 && currentMotion !== next.lastProcessedMotion) {
    next.lastProcessedMotion = currentMotion;
    next.lastProcessedMotionMs = now;

    const bindings: any[] = pkg.rules?.motionBindings || [];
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
            t => t.role === targetRole && !t.hit && !t.miss
          );
          if (targetIdx >= 0) {
            const updated = [...next.activeTargets];
            updated[targetIdx] = { ...updated[targetIdx], hit: true, hitAtMs: now };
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

  // Clean up old targets
  next.activeTargets = next.activeTargets.filter(t => {
    if (t.hit) return now - t.hitAtMs < 600;
    if (t.miss) return false;
    if (now - t.spawnedAtMs > 5000) return false; // auto-miss expired
    return true;
  });

  return next;
}
