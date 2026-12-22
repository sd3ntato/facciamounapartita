import type { Take } from '../../scopa/state.ts';
import type { TableView } from '../../scopa/table.ts';
import type { Cue } from '../cue.ts';

export interface Changes {
  readonly laid: { readonly seat: number; readonly card: number } | null;
  readonly taken: Take | null;
  readonly redealt: boolean;
}

const NOTHING: Changes = { laid: null, taken: null, redealt: false };
const HAND = 3;
const LYING = 4;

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
  return now.phase === 'play' && now.lying.length === LYING && now.players.every(({ cards, won }) => cards === HAND && won === 0);
}

function ours(table: TableView | null, you: number | null): boolean {
  return table?.phase === 'play' && table.turn === you;
}

export function closing(old: TableView | null, now: TableView | null, you: number | null): Cue[] {
  const found: Cue[] = [];
  if (ours(now, you) && !ours(old, you)) found.push('turn');
  if (old?.outcome === null && now !== null && now.outcome !== null) found.push('end');
  return found;
}
