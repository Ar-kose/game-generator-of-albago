import type { ChecklistItem } from '@/lib/types';

export function validateRunnerDodge(pkg: any): ChecklistItem[] {
  const items: ChecklistItem[] = [];

  const hasBindings = Array.isArray(pkg.rules?.motionBindings) && pkg.rules.motionBindings.length > 0;
  items.push({
    key: 'dodge_motion_bindings',
    label: 'RUNNER_DODGE: rules.motionBindings dizisi var',
    passed: hasBindings,
  });

  const hasLanes = typeof pkg.rules?.lanes === 'number' && pkg.rules.lanes > 0;
  items.push({
    key: 'dodge_lanes',
    label: 'RUNNER_DODGE: rules.lanes > 0',
    passed: hasLanes,
  });

  const hasObstacleEveryMs = typeof pkg.rules?.obstacleEveryMs === 'number' && pkg.rules.obstacleEveryMs > 0;
  items.push({
    key: 'dodge_obstacle_interval',
    label: 'RUNNER_DODGE: rules.obstacleEveryMs tanımlı',
    passed: hasObstacleEveryMs,
  });

  return items;
}
