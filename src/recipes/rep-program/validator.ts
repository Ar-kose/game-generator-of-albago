import type { ChecklistItem } from '@/lib/types';

export function validateRepProgram(pkg: any): ChecklistItem[] {
  const items: ChecklistItem[] = [];

  const hasSteps = Array.isArray(pkg.rules?.steps) && pkg.rules.steps.length > 0;
  items.push({
    key: 'rep_steps',
    label: 'REP_PROGRAM: rules.steps dizisi var ve boş değil',
    passed: hasSteps,
  });

  if (hasSteps) {
    const allHaveMotion = pkg.rules.steps.every((s: any) => typeof s.motion === 'string');
    items.push({
      key: 'rep_steps_motion',
      label: 'REP_PROGRAM: Her adımda motion tanımlı',
      passed: allHaveMotion,
    });

    const allHaveDuration = pkg.rules.steps.every((s: any) => typeof s.durationSec === 'number' && s.durationSec > 0);
    items.push({
      key: 'rep_steps_duration',
      label: 'REP_PROGRAM: Her adımda durationSec > 0',
      passed: allHaveDuration,
    });

    const allHaveTargetReps = pkg.rules.steps.every((s: any) => typeof s.targetReps === 'number');
    items.push({
      key: 'rep_steps_target_reps',
      label: 'REP_PROGRAM: Her adımda targetReps tanımlı',
      passed: allHaveTargetReps,
    });
  }

  return items;
}
