import { ACE, HIGH_ACE, KING, plain, type Suit } from '../game/french.ts';
import { JACK, QUEEN, suitOf } from './cards.ts';

export interface Meld {
  readonly kind: 'four' | 'run';
  readonly cards: readonly number[];
  readonly points: number;
}

const FOURS: readonly (readonly [number, number])[] = [[QUEEN, 100], [KING, 100], [10, 100], [ACE, 100], [9, 150], [JACK, 200]];
const RUNS: ReadonlyMap<number, number> = new Map([[3, 20], [4, 50], [5, 100]]);
const LONGEST = 5;

function height(id: number): number {
  const { rank } = plain(id);
  return rank === ACE ? HIGH_ACE : rank;
}

function foursIn(hand: readonly number[]): Meld[] {
  return FOURS.flatMap(([rank, points]): Meld[] => {
    const cards = hand.filter(id => plain(id).rank === rank);
    return cards.length === 4 ? [{ kind: 'four', cards, points }] : [];
  });
}

function runsIn(hand: readonly number[]): Meld[] {
  const rows: number[][] = [];
  for (const id of [...hand].sort((one, other) => suitOf(one) - suitOf(other) || height(one) - height(other))) {
    const row = rows.at(-1);
    const last = row?.at(-1);
    if (row !== undefined && last !== undefined && suitOf(last) === suitOf(id) && height(last) + 1 === height(id)) row.push(id);
    else rows.push([id]);
  }
  return rows.flatMap((cards): Meld[] => {
    const points = RUNS.get(Math.min(cards.length, LONGEST));
    return points === undefined ? [] : [{ kind: 'run', cards, points }];
  });
}

export function meldsIn(hand: readonly number[]): Meld[] {
  const fours = foursIn(hand);
  const used = fours.flatMap(({ cards }) => cards);
  return [...fours, ...runsIn(hand.filter(id => !used.includes(id)))];
}

export function meldRank({ kind, cards }: Meld, trump: Suit): number {
  const [first] = cards;
  const top = cards.at(-1);
  if (first === undefined || top === undefined) throw new Error('a meld has no cards');
  if (kind === 'four') return 10_000 + FOURS.findIndex(([rank]) => rank === plain(first).rank);
  return Math.min(cards.length, LONGEST) * 1000 + height(top) * 10 + (suitOf(top) === trump ? 1 : 0);
}
