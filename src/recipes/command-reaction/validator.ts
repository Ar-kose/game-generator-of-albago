import type { ChecklistItem } from '@/lib/types';

export function validateCommandReaction(pkg: any): ChecklistItem[] {
  const items: ChecklistItem[] = [];

  const hasCommands = Array.isArray(pkg.rules?.commands) && pkg.rules.commands.length > 0;
  items.push({
    key: 'cr_commands',
    label: 'COMMAND_REACTION: rules.commands dizisi var ve boş değil',
    passed: hasCommands,
  });

  const hasInterval = typeof pkg.rules?.commandEveryMs === 'number' && pkg.rules.commandEveryMs > 0;
  items.push({
    key: 'cr_interval',
    label: 'COMMAND_REACTION: rules.commandEveryMs pozitif sayı',
    passed: hasInterval,
  });

  if (hasCommands) {
    const allHavePrompt = pkg.rules.commands.every((c: any) => typeof c.prompt === 'string' && c.prompt.length > 0);
    items.push({
      key: 'cr_prompts',
      label: 'COMMAND_REACTION: her command bir prompt metni içeriyor',
      passed: allHavePrompt,
    });

    const allHaveMotion = pkg.rules.commands.every((c: any) => typeof c.expectedMotion === 'string');
    items.push({
      key: 'cr_motions',
      label: 'COMMAND_REACTION: her command bir expectedMotion içeriyor',
      passed: allHaveMotion,
    });
  }

  return items;
}
