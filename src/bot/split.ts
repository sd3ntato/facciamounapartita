import { card } from '../game/cards.ts';
import type { Meld } from '../game/meld.ts';
import { groupsWith } from './groups.ts';

export interface Split {
  readonly groups: readonly Meld[];
  readonly worth: number;
}

export interface Values {
  readonly together: (meld: Meld) => number;
  readonly alone: (id: number) => number;
}

const NOTHING: Split = { groups: [], worth: 0 };

export function without(hand: readonly number[], gone: readonly number[]): number[] {
  return hand.filter(id => !gone.includes(id));
}

export function splitter(values: Values): (hand: readonly number[]) => Split {
  const known = new Map<string, Split>();
  const search = (hand: readonly number[]): Split => {
    const [first, ...rest] = hand;
    if (first === undefined) return NOTHING;
    const later = split(rest);
    const skipped = { groups: later.groups, worth: later.worth + values.alone(first) };
    const held = card(first);
    if (held.kind === 'joker') return skipped;
    return groupsWith(held, rest).reduce<Split>((best, meld) => {
      const other = split(without(rest, meld.cards));
      const worth = other.worth + values.together(meld);
      return worth > best.worth ? { groups: [meld, ...other.groups], worth } : best;
    }, skipped);
  };
  const split = (hand: readonly number[]): Split => {
    const key = hand.join();
    const best = known.get(key) ?? search(hand);
    known.set(key, best);
    return best;
  };
  return hand => split([...hand].sort((a, b) => a - b));
}
