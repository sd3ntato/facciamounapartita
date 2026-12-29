import { untouched as begun } from '../../rubamazzo/deal.ts';
import { untouched } from '../../scopa/deal.ts';
import type { TakingTable } from './tables.ts';

export interface Taken {
  readonly seat: number;
  readonly cards: readonly number[];
}

export interface Changes {
  readonly laid: { readonly seat: number; readonly card: number } | null;
  readonly taken: Taken | null;
  readonly redealt: boolean;
}

const NOTHING: Changes = { laid: null, taken: null, redealt: false };

function same(one: Taken, other: Taken | null): boolean {
  return one.cards.length === other?.cards.length && one.cards.every(id => other.cards.includes(id));
}

export function changes(old: TakingTable | null, now: TakingTable | null): Changes {
  if (old === null || now === null || old.outcome !== null) return NOTHING;
  const card = now.lying.find(id => !old.lying.includes(id));
  return {
    laid: card === undefined ? null : { seat: old.turn, card },
    taken: old.take !== null && !same(old.take, now.take) ? old.take : null,
    redealt: now.stock < old.stock,
  };
}

export function dealt(old: TakingTable | null, now: TakingTable | null): boolean {
  if (now === null || old?.outcome === null) return false;
  const hands = now.players.map(({ cards }) => cards);
  return now.game === 'rubamazzo' ? begun(now.stock, hands) : untouched(now.stock, hands, now.game);
}
