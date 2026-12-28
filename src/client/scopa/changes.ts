import { shareOf } from '../../scopa/deal.ts';
import type { Take } from '../../scopa/state.ts';
import type { TableView } from '../../scopa/table.ts';

export interface Changes {
  readonly laid: { readonly seat: number; readonly card: number } | null;
  readonly taken: Take | null;
  readonly redealt: boolean;
}

const NOTHING: Changes = { laid: null, taken: null, redealt: false };

function same(one: Take, other: Take | null): boolean {
  return one.cards.length === other?.cards.length && one.cards.every(id => other.cards.includes(id));
}

export function changes(old: TableView | null, now: TableView | null): Changes {
  if (old === null || now === null || old.outcome !== null) return NOTHING;
  const card = now.lying.find(id => !old.lying.includes(id));
  return {
    laid: card === undefined ? null : { seat: old.turn, card },
    taken: old.take !== null && !same(old.take, now.take) ? old.take : null,
    redealt: now.stock < old.stock,
  };
}

export function dealt(old: TableView | null, now: TableView | null): boolean {
  if (now === null || old?.outcome === null) return false;
  const { hand, lying } = shareOf(now.game);
  return now.phase === 'play' && now.lying.length === lying && now.players.every(({ cards, won }) => cards === hand && won === 0);
}
