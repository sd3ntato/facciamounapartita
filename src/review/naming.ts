import { SPOKEN } from '../bolognese/moves.ts';
import { CONTRACTS } from '../terziglio/moves.ts';
import type { AnyTable } from '../views.ts';
import type { Named } from './report.ts';

const OFFERED: readonly unknown[] = [...CONTRACTS, ...Object.keys(SPOKEN)];
export const BIDS: readonly string[] = [...CONTRACTS, ...Object.values(SPOKEN)];

function numbers(value: unknown): number[] {
  if (typeof value === 'number') return [value];
  if (Array.isArray(value)) return value.flatMap(numbers);
  if (typeof value === 'object' && value !== null && 'cards' in value) return numbers(value.cards);
  return [];
}

export function named(play: unknown): Named {
  if (typeof play !== 'object' || play === null || !('type' in play) || typeof play.type !== 'string') return { type: 'relinquished', cards: [], amount: null };
  const { type } = play;
  const cards = Object.entries(play).flatMap(([key, value]) => (['card', 'cards', 'take', 'groups'].includes(key) ? numbers(value) : []));
  const amount = Object.entries(play).find(([key]) => ['by', 'chips', 'rank', 'suit'].includes(key))?.[1];
  if (type === 'bid' && 'contract' in play) return { type, cards, amount: OFFERED.indexOf(play.contract) };
  return { type: type === 'lead' ? 'throw' : type, cards, amount: typeof amount === 'number' ? amount : null };
}

export function laidNow(move: Named, table: AnyTable): Named {
  if (move.type !== 'stage' || table.game === 'machiavelli' || !('draft' in table)) return move;
  const before = table.draft.flatMap(({ cards }) => cards);
  const added = move.cards.filter(id => !before.includes(id));
  return added.length > 0 ? { ...move, type: 'lay', cards: added } : { ...move, type: 'recall', cards: before.filter(id => !move.cards.includes(id)) };
}

export function sameness({ type, cards, amount }: Named): string {
  return [type, amount, ...[...cards].sort((one, other) => one - other)].join(' ');
}
