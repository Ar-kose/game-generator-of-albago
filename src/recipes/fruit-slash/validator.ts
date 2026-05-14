import type { ChecklistItem } from '@/lib/types';

export function validateFruitSlash(pkg: any): ChecklistItem[] {
  const items: ChecklistItem[] = [];

  const hasBindings = Array.isArray(pkg.rules?.motionBindings) && pkg.rules.motionBindings.length > 0;
  items.push({
    key: 'fruit_motion_bindings',
    label: 'FRUIT_SLASH: rules.motionBindings dizisi var',
    passed: hasBindings,
  });

  const hasTargets = Array.isArray(pkg.assets?.targets) && pkg.assets.targets.length > 0;
  items.push({
    key: 'fruit_targets',
    label: 'FRUIT_SLASH: assets.targets dizisi var',
    passed: hasTargets,
  });

  const hasSpawn = !!(pkg.rules?.spawn);
  items.push({
    key: 'fruit_spawn',
    label: 'FRUIT_SLASH: rules.spawn tanımlı',
    passed: hasSpawn,
  });

  return items;
}
