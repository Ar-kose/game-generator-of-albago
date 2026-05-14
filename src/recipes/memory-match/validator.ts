import type { ChecklistItem } from '@/lib/types';

export function validateMemoryMatch(pkg: any): ChecklistItem[] {
  const items: ChecklistItem[] = [];

  const hasPairs = Array.isArray(pkg.rules?.pairs) && pkg.rules.pairs.length > 0;
  const hasCards = Array.isArray(pkg.rules?.cards) && pkg.rules.cards.length > 0;

  items.push({
    key: 'memory_pairs_or_cards',
    label: 'MEMORY_MATCH: rules.pairs veya rules.cards dizisi var ve boş değil',
    passed: hasPairs || hasCards,
  });

  if (hasPairs) {
    const allValid = pkg.rules.pairs.every(
      (p: any) => p.pairId && p.left?.text && p.right?.text,
    );
    items.push({
      key: 'memory_pairs_valid',
      label: 'MEMORY_MATCH: Her pair pairId, left.text, right.text içeriyor',
      passed: allValid,
    });
  }

  if (hasCards) {
    const allValid = pkg.rules.cards.every(
      (c: any) => c.cardId && c.frontText && c.backText,
    );
    items.push({
      key: 'memory_cards_valid',
      label: 'MEMORY_MATCH: Her card cardId, frontText, backText içeriyor',
      passed: allValid,
    });
  }

  return items;
}
