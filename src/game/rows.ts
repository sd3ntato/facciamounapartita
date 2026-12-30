import { ACE, card, HIGH_ACE, isPlain, positionsFrom, type Suit } from './french.ts';

export function rowsIn(hand: readonly number[], suit: Suit, wild: number | null, low: number): number[][] {
  const slots = new Map<number, number>();
  for (const id of hand) {
    const held = card(id);
    if (!isPlain(held) || held.suit !== suit) continue;
    const free = positionsFrom(low, held.rank).filter(at => !slots.has(at));
    if (free.length > 0) for (const at of free) slots.set(at, id);
    else if (held.rank === ACE) slots.set(HIGH_ACE, id);
  }
  const found: number[][] = [];
  for (let start = low; start <= HIGH_ACE; start += 1) {
    const chosen: number[] = [];
    let spare = wild;
    for (let at = start; at <= HIGH_ACE; at += 1) {
      const id = slots.get(at) ?? spare;
      if (id === null || chosen.includes(id)) break;
      if (id === spare) spare = null;
      chosen.push(id);
      found.push([...chosen]);
    }
  }
  return found;
}

const ALIKE = 8;
const NEXT_TO = 9;
const NEAR = 6;

export function closeness(id: number, hand: readonly number[], wild: (id: number) => boolean): number {
  const held = card(id);
  if (!isPlain(held)) return 0;
  return hand.reduce((sum, other) => {
    const near = card(other);
    if (other === id || !isPlain(near) || wild(other)) return sum;
    if (near.rank === held.rank) return sum + ALIKE;
    const gap = near.suit === held.suit ? Math.abs(near.rank - held.rank) : Infinity;
    return sum + (gap === 1 ? NEXT_TO : gap === 2 ? NEAR : 0);
  }, 0);
}
