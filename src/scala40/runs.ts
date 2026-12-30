import { ACE, card, HIGH_ACE, isPlain, positionsFrom, type Suit } from '../game/french.ts';
import { type RunMeld, SHORTEST_MELD } from '../game/meld.ts';
import { jokerCount, MAX_JOKERS } from './meld.ts';

export const LONGEST = 13;

interface Ladder {
  readonly low: number;
  readonly longest: number;
}

export interface Runs {
  readonly makeRun: (ids: readonly number[]) => RunMeld | null;
  readonly extendRun: (meld: RunMeld, ids: readonly number[]) => RunMeld | null;
}

function suit(ids: readonly number[]): Suit | null {
  const plains = ids.map(card).filter(isPlain);
  const [first] = plains;
  if (first === undefined || plains.some(plain => plain.suit !== first.suit)) return null;
  return first.suit;
}

function fits(ids: readonly number[], longest: number): boolean {
  return ids.length >= SHORTEST_MELD && ids.length <= longest && jokerCount(ids) <= MAX_JOKERS;
}

function place(start: number, length: number, fixed: ReadonlyMap<number, number>, ids: readonly number[], low: number): number[] | null {
  const placed = new Map(fixed);
  const jokers: number[] = [];
  for (const id of ids) {
    const held = card(id);
    if (held.kind === 'joker') {
      jokers.push(id);
      continue;
    }
    const slot = positionsFrom(low, held.rank).find(at => at >= start && at < start + length && !placed.has(at));
    if (slot === undefined) return null;
    placed.set(slot, id);
  }
  const cards = Array.from({ length }, (_, index) => placed.get(start + index) ?? jokers.pop());
  const filled = cards.filter((id): id is number => id !== undefined);
  return filled.length === length && jokers.length === 0 ? filled : null;
}

function layout(ids: readonly number[], length: number, fixed: ReadonlyMap<number, number>, lowest: number, highest: number, { low, longest }: Ladder): RunMeld | null {
  const colour = suit([...fixed.values(), ...ids]);
  if (colour === null || !fits([...fixed.values(), ...ids], longest)) return null;
  for (let start = Math.min(highest, HIGH_ACE - length + 1); start >= Math.max(lowest, low); start -= 1) {
    const cards = place(start, length, fixed, ids, low);
    if (cards !== null) return { kind: 'run', suit: colour, start, cards };
  }
  return null;
}

export function runsOn(ladder: Ladder): Runs {
  return {
    makeRun: ids => layout(ids, ids.length, new Map(), ladder.low, HIGH_ACE, ladder),
    extendRun: (meld, ids) => {
      const fixed = new Map(meld.cards.map((id, index) => [meld.start + index, id]));
      const extended = layout(ids, meld.cards.length + ids.length, fixed, meld.start - ids.length, meld.start, ladder);
      return extended?.suit === meld.suit ? extended : null;
    },
  };
}

export const { makeRun, extendRun } = runsOn({ low: ACE, longest: LONGEST });
