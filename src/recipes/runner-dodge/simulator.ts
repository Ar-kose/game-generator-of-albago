import type { SimState } from '@/lib/types';
import type { SpawnedTarget } from '@/lib/types';
import type { MotionResult } from '@/lib/motion-classifier';

interface RunnerDodgeExtension {
  activeTargets: SpawnedTarget[];
  lastSpawnMs: number;
  targetIdCounter: number;
  lastProcessedMotion: string | null;
}

export function createRunnerDodgeState(): Record<string, any> {
  return {
    activeTargets: [] as SpawnedTarget[],
    lastSpawnMs: 0,
    targetIdCounter: 0,
    lastProcessedMotion: null,
  };
}

export function runnerDodgeTick(
  state: SimState,
  pkg: any,
  motion: MotionResult,
  deltaMs: number,
): SimState {
  const next = { ...state } as SimState & RunnerDodgeExtension;
  const rules = pkg.rules;
  if (!rules) return next;

  const lanes = rules.lanes || 3;
  const now = next.phaseElapsedMs;

  // Spawn obstacles
  next.lastSpawnMs += deltaMs;
  const interval = rules.obstacleEveryMs || 1500;

  if (next.lastSpawnMs >= interval) {
    next.lastSpawnMs = 0;
    next.targetIdCounter++;

    const randomLane = Math.floor(Math.random() * lanes);
    const obstacleType = Math.random() > 0.5 ? 'obstacle_low' : 'obstacle_wide';
    const label = obstacleType === 'obstacle_low' ? 'Alçak Engel' : 'Geniş Engel';

    next.activeTargets = [...next.activeTargets, {
      id: next.targetIdCounter,
      key: obstacleType,
      label,
      role: 'OBSTACLE' as const,
      x: randomLane * (100 / lanes) + (100 / lanes) / 2,
      y: -10, // start above screen
      lane: randomLane,
      spawnedAtMs: now,
      hit: false,
      hitAtMs: 0,
      miss: false,
    }];
    next.lastEvent = 'Engel belirdi!';
  }

  // Move obstacles downward (speed: 0.05 percent per ms)
  const targets = next.activeTargets || [];
  next.activeTargets = targets.map(t => {
    if (t.hit || t.miss) return t;
    return { ...t, y: t.y + 0.05 * deltaMs };
  });

  // Process motion on change
  const currentMotion = (motion.motion || (next.bodyInFrame ? 'STAND' : null)) as string | null;
  if (motion.confidence > 0.5 && currentMotion !== next.lastProcessedMotion) {
    next.lastProcessedMotion = currentMotion;

    const bindings: any[] = pkg.rules?.motionBindings || [];
    for (const binding of bindings) {
      if (binding.motion === currentMotion) {
        if (binding.action === 'DODGE_LOW' || binding.action === 'DODGE_WIDE') {
          // Find the closest obstacle in the danger zone
          const targetIdx = next.activeTargets.findIndex(
            t => !t.hit && !t.miss && t.y > 20 && t.y < 80
          );
          if (targetIdx >= 0) {
            const updated = [...next.activeTargets];
            updated[targetIdx] = { ...updated[targetIdx], hit: true, hitAtMs: now };
            next.activeTargets = updated;
            next.score += pkg.scoring?.baseCorrect || 10;
            next.combo++;
            next.maxCombo = Math.max(next.maxCombo, next.combo);
            if (next.combo > 1) {
              next.score += (pkg.scoring?.comboBonus || 5) * Math.min(next.combo, pkg.scoring?.maxCombo || 5);
            }
            next.lastEvent = `${currentMotion} → Engeli aştın! +${pkg.scoring?.baseCorrect || 10}`;
          }
        } else if (binding.action === 'PENALTY') {
          next.score = Math.max(0, next.score + (pkg.scoring?.badFormPenalty || -5));
          next.combo = 0;
          next.lastEvent = `Kötü form! ${pkg.scoring?.badFormPenalty || -5}`;
        }
        break;
      }
    }
  }

  // Check for misses (obstacles that passed below the screen)
  let missed = false;
  next.activeTargets = next.activeTargets.filter(t => {
    if (t.hit) return now - t.hitAtMs < 600;
    if (t.miss) return false;
    if (t.y > 100) {
      missed = true;
      return false;
    }
    return true;
  });

  if (missed) {
    next.score = Math.max(0, next.score + (pkg.scoring?.wrongPenalty || -5));
    next.combo = 0;
    next.lastEvent = `Engel kaçtı! ${pkg.scoring?.wrongPenalty || -5}`;
  }

  return next;
}
