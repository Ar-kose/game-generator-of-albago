import type { ChecklistItem } from '@/lib/types';

export function validateTargetHit(pkg: any): ChecklistItem[] {
  const items: ChecklistItem[] = [];

  const hasTargets = Array.isArray(pkg.rules?.targets) && pkg.rules.targets.length > 0;
  items.push({
    key: 'target_hit_targets',
    label: 'TARGET_HIT: rules.targets dizisi var ve en az 1 hedef iceriyor',
    passed: hasTargets,
  });

  if (hasTargets) {
    const allValid = pkg.rules.targets.every((t: any, _i: number) => {
      return (
        typeof t.x === 'number' && t.x >= 0 && t.x <= 1 &&
        typeof t.y === 'number' && t.y >= 0 && t.y <= 1 &&
        typeof t.radius === 'number' && t.radius >= 0.02 && t.radius <= 0.35 &&
        Array.isArray(t.hitBy) && t.hitBy.length > 0 &&
        typeof t.points === 'number' && t.points > 0
      );
    });
    items.push({
      key: 'target_hit_targets_valid',
      label: 'TARGET_HIT: tum hedeflerin x, y, radius, hitBy, points alanlari gecerli',
      passed: allValid,
    });
  }

  const hasSpawn = !!(pkg.rules?.spawn);
  items.push({
    key: 'target_hit_spawn',
    label: 'TARGET_HIT: rules.spawn tanimli',
    passed: hasSpawn,
  });

  if (hasSpawn) {
    const validMode = ['RANDOM', 'STATIC', 'SEQUENCE'].includes(pkg.rules.spawn.spawnMode);
    items.push({
      key: 'target_hit_spawn_mode',
      label: 'TARGET_HIT: rules.spawn.spawnMode gecerli (RANDOM|STATIC|SEQUENCE)',
      passed: validMode,
    });
  }

  return items;
}
