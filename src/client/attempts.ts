import type { Command } from '../protocol.ts';
import { LONGEST_DETAIL } from '../visiting.ts';
import type { AnyTable } from '../views.ts';

function written(cards: readonly number[]): string {
  return cards.join(' ');
}

function onMeld(kind: string, cards: readonly number[], table: AnyTable, index: number): string {
  if (!('melds' in table)) throw new Error('this game has no melds');
  const meld = table.melds[index];
  return `${kind} ${written(cards)} > ${meld === undefined ? '?' : written(meld.cards)}`;
}

export function attempted(command: Command, table: AnyTable): string | null {
  switch (command.type) {
    case 'attach': return onMeld('attach', command.cards, table, command.meld).slice(0, LONGEST_DETAIL);
    case 'swap': return onMeld('swap', [command.card], table, command.meld).slice(0, LONGEST_DETAIL);
    case 'lay': return 'cards' in command ? `lay ${written(command.cards)}`.slice(0, LONGEST_DETAIL) : null;
    default: return null;
  }
}

export function drafted(table: AnyTable): string | null {
  if (!('draft' in table) || table.draft.length === 0) return null;
  return `draft ${table.draft.map(({ cards }) => written(cards)).join(' / ')}`.slice(0, LONGEST_DETAIL);
}
