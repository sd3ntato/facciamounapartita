import { entry } from '../game/errors.ts';
import { ACE, HIGH_ACE, plain } from '../game/french.ts';

export type Shape = 'high' | 'pair' | 'pairs' | 'three' | 'straight' | 'full' | 'flush' | 'four' | 'royal';
type Reach = 'low' | 'middle' | 'high';

export interface Worth {
  readonly shape: Shape;
  readonly ranks: readonly number[];
  readonly suit: number;
  readonly reach: Reach | null;
}

export const HAND = 5;
const SHAPES: readonly Shape[] = ['high', 'pair', 'pairs', 'three', 'straight', 'full', 'flush', 'four', 'royal'];
const SUIT_WORTH = [0, 3, 2, 1] as const;
const OVER: Readonly<Record<Reach, Reach>> = { low: 'high', high: 'middle', middle: 'low' };
const SMALLEST = 11;

export function lowestFor(seats: number): number {
  return SMALLEST - seats;
}

function highOf(id: number): number {
  const { rank } = plain(id);
  return rank === ACE ? HIGH_ACE : rank;
}

function grouped(cards: readonly number[]): number[][] {
  const ranks = [...new Set(cards.map(highOf))].sort((one, other) => other - one);
  return ranks.map(rank => cards.filter(id => highOf(id) === rank)).sort((one, other) => other.length - one.length);
}

function topOf(group: readonly number[]): number {
  return highOf(entry(group, 0, 'card'));
}

function reachOf(ranks: readonly number[], lowest: number): Reach | null {
  if (ranks.length !== HAND) return null;
  const [top, next, ...rest] = ranks;
  const bottom = entry(rest, rest.length - 1, 'rank');
  if (top === HIGH_ACE && bottom === lowest && next === lowest + rest.length) return 'low';
  return top === bottom + rest.length + 1 ? (top === HIGH_ACE ? 'high' : 'middle') : null;
}

function shapeOf(sizes: readonly number[], flush: boolean, straight: boolean): Shape {
  const [most = 0, next = 0] = sizes;
  if (flush && straight) return 'royal';
  if (most === 4) return 'four';
  if (flush) return 'flush';
  if (most === 3) return next === 2 ? 'full' : 'three';
  if (straight) return 'straight';
  if (most === 2) return next === 2 ? 'pairs' : 'pair';
  return 'high';
}

export function worthOf(cards: readonly number[], lowest: number): Worth {
  const found = grouped(cards);
  const reach = reachOf(found.map(topOf), lowest);
  const groups = reach === 'low' ? [...found.slice(1), ...found.slice(0, 1)] : found;
  const flush = cards.length === HAND && new Set(cards.map(id => plain(id).suit)).size === 1;
  const shape = shapeOf(groups.map(group => group.length), flush, reach !== null);
  return {
    shape,
    ranks: groups.map(topOf),
    suit: Math.max(...entry(groups, 0, 'group').map(id => SUIT_WORTH[plain(id).suit])),
    reach: shape === 'royal' ? reach : null,
  };
}

function compared(one: readonly number[], other: readonly number[]): number {
  return one.map((value, at) => value - entry(other, at, 'value')).find(difference => difference !== 0) ?? 0;
}

export function beats(one: Worth, other: Worth): boolean {
  if (one.shape !== other.shape) return SHAPES.indexOf(one.shape) > SHAPES.indexOf(other.shape);
  if (one.reach !== null && other.reach !== null && one.reach !== other.reach) return OVER[one.reach] === other.reach;
  return compared([...one.ranks, one.suit], [...other.ranks, other.suit]) > 0;
}
