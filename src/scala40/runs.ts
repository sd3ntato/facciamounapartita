import { ACE, card, HIGH_ACE, isPlain, type Suit } from './cards.ts';
import { jokerCount, MAX_JOKERS, type RunMeld, SHORTEST_MELD } from './meld.ts';

export const LONGEST = 13;

export function positions(rank: number): readonly number[] {
  return rank === ACE ? [ACE, HIGH_ACE] : [rank];
}

function suit(ids: readonly number[]): Suit | null {
  const plains = ids.map(card).filter(isPlain);
  const [first] = plains;
  if (first === undefined || plains.some(plain => plain.suit !== first.suit)) return null;
  return first.suit;
}

function fits(ids: readonly number[]): boolean {
  return ids.length >= SHORTEST_MELD && ids.length <= LONGEST && jokerCount(ids) <= MAX_JOKERS;
}

function place(start: number, length: number, fixed: ReadonlyMap<number, number>, ids: readonly number[]): number[] | null {
  const placed = new Map(fixed);
  const jokers: number[] = [];
  for (const id of ids) {
    const held = card(id);
    if (held.kind === 'joker') {
      jokers.push(id);
      continue;
    }
    const slot = positions(held.rank).find(at => at >= start && at < start + length && !placed.has(at));
    if (slot === undefined) return null;
    placed.set(slot, id);
  }
  const cards = Array.from({ length }, (_, index) => placed.get(start + index) ?? jokers.pop());
  const filled = cards.filter((id): id is number => id !== undefined);
  return filled.length === length && jokers.length === 0 ? filled : null;
}

function layout(ids: readonly number[], length: number, fixed: ReadonlyMap<number, number>, lowest: number, highest: number): RunMeld | null {
  const colour = suit([...fixed.values(), ...ids]);
  if (colour === null || !fits([...fixed.values(), ...ids])) return null;
  for (let start = Math.min(highest, HIGH_ACE - length + 1); start >= Math.max(lowest, ACE); start -= 1) {
    const cards = place(start, length, fixed, ids);
    if (cards !== null) return { kind: 'run', suit: colour, start, cards };
  }
  return null;
}

export function makeRun(ids: readonly number[]): RunMeld | null {
  return layout(ids, ids.length, new Map(), ACE, HIGH_ACE);
}

export function extendRun(meld: RunMeld, ids: readonly number[]): RunMeld | null {
  const fixed = new Map(meld.cards.map((id, index) => [meld.start + index, id]));
  const extended = layout(ids, meld.cards.length + ids.length, fixed, meld.start - ids.length, meld.start);
  return extended?.suit === meld.suit ? extended : null;
}
