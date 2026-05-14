import type { ChecklistItem } from '@/lib/types';

export function validateHoldChallenge(pkg: any): ChecklistItem[] {
  const items: ChecklistItem[] = [];

  const hasHold = !!(pkg.rules?.hold);
  items.push({
    key: 'hold_rules_exist',
    label: 'HOLD_CHALLENGE: rules.hold tanimli',
    passed: hasHold,
  });

  const hold = pkg.rules?.hold;
  const validDuration =
    hold && typeof hold.targetHoldSec === 'number' && hold.targetHoldSec >= 3 && hold.targetHoldSec <= 300;
  items.push({
    key: 'hold_duration',
    label: 'HOLD_CHALLENGE: targetHoldSec 3-300 saniye arasinda',
    passed: !!validDuration,
  });

  const validPoseType = hold && ['PLANK', 'BALANCE', 'CUSTOM'].includes(hold.poseType);
  items.push({
    key: 'hold_pose_type',
    label: 'HOLD_CHALLENGE: poseType gecerli (PLANK|BALANCE|CUSTOM)',
    passed: !!validPoseType,
  });

  return items;
}
