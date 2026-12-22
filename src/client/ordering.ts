import { card } from '../game/cards.ts';
import type { Order } from './store.ts';

const JOKERS_LAST = 1000;

function weight(id: number, order: Order): number {
  const held = card(id);
  if (held.kind === 'joker') return JOKERS_LAST + id;
  return order === 'suit' ? held.suit * 100 + held.rank : held.rank * 10 + held.suit;
}

export function ordered(held: readonly number[], order: Order, arranged: readonly number[] | null): number[] {
  if (arranged === null) return [...held].sort((a, b) => weight(a, order) - weight(b, order) || a - b);
  return [...arranged.filter(id => held.includes(id)), ...held.filter(id => !arranged.includes(id))];
}

export function moved(ids: readonly number[], id: number, before: number | null): number[] {
  const others = ids.filter(held => held !== id);
  const at = before === null ? others.length : others.indexOf(before);
  if (at < 0) throw new Error(`card ${String(before)} is not in the hand`);
  return [...others.slice(0, at), id, ...others.slice(at)];
}
