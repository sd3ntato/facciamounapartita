import { card, DECK, RANKS } from '../game/neapolitan.ts';
import type { Shuffle } from '../game/random.ts';

export const LEVELS = 7;
const LYING = LEVELS * (LEVELS + 1) / 2;
const PATIENCE = 3000;

export type Move = readonly number[];
export const TURN: Move = [];

export interface Pyramid {
  readonly lying: readonly (number | null)[];
  readonly stock: readonly number[];
  readonly waste: readonly number[];
}

export const CARDS: readonly number[] = DECK.map(({ id }) => id);

const LEVEL_OF: readonly number[] = Array.from({ length: LEVELS }, (_, level) => Array.from({ length: level + 1 }, () => level)).flat();

export function levelOf(place: number): number {
  const level = LEVEL_OF[place];
  if (level === undefined) throw new Error(`the pyramid has no place ${String(place)}`);
  return level;
}

function turned(stock: readonly number[], waste: readonly number[]): Pick<Pyramid, 'stock' | 'waste'> {
  const left = stock.length === 0 ? [...waste].reverse() : stock;
  const next = left.at(-1);
  if (next === undefined) throw new Error('there is nothing to turn');
  return { stock: left.slice(0, -1), waste: stock.length === 0 ? [next] : [...waste, next] };
}

export function raised(deck: readonly number[]): Pyramid {
  return { lying: deck.slice(0, LYING), ...turned(deck.slice(LYING), []) };
}

export function uncovered(lying: readonly (number | null)[]): number[] {
  return lying.flatMap((id, place) => {
    const below = place + levelOf(place) + 1;
    return id === null || (lying[below] ?? null) !== null || (lying[below + 1] ?? null) !== null ? [] : [id];
  });
}

export function isWon({ lying }: Pick<Pyramid, 'lying'>): boolean {
  return lying.every(id => id === null);
}

export function turnable({ lying, stock, waste }: Pyramid): boolean {
  return !isWon({ lying }) && (stock.length > 0 || waste.length > 1);
}

export function goes(cards: readonly number[]): boolean {
  return cards.length > 0 && cards.length <= 2 && new Set(cards).size === cards.length && cards.reduce((total, id) => total + card(id).rank, 0) === RANKS;
}

export function reachable({ lying, waste }: Pyramid): number[] {
  return isWon({ lying }) ? [] : [...uncovered(lying), ...waste.slice(-1)];
}

export function fits(table: Pyramid, move: Move): boolean {
  if (move.length === 0) return turnable(table);
  const free = reachable(table);
  return goes(move) && move.every(id => free.includes(id));
}

export function moved(table: Pyramid, move: Move): Pyramid {
  if (!fits(table, move)) throw new Error(`${move.length === 0 ? 'the stock' : move.join(' and ')} cannot go`);
  const { lying, stock, waste } = table;
  if (move.length === 0) return { lying, ...turned(stock, waste) };
  return { lying: lying.map(id => (id !== null && move.includes(id) ? null : id)), stock, waste: waste.filter(id => !move.includes(id)) };
}

function takings(lying: readonly (number | null)[], aside: readonly number[]): Move[] {
  const free = uncovered(lying);
  const pairs = free.flatMap((one, index) => [...free.slice(index + 1), ...aside].map(other => [one, other]));
  return [...free.map(id => [id]), ...pairs].filter(goes);
}

export function isStuck({ lying, stock, waste }: Pyramid): boolean {
  return !isWon({ lying }) && takings(lying, [...stock, ...waste]).length === 0;
}

interface Search {
  readonly lying: readonly (number | null)[];
  readonly aside: readonly number[];
}

function nameOf({ lying, aside }: Search): string {
  return `${lying.map(id => (id === null ? 0 : 1)).join('')} ${aside.map(id => card(id).rank).sort((one, other) => one - other).join()}`;
}

export function isSolvable({ lying, stock, waste }: Pyramid): boolean {
  const seen = new Set<string>();
  const open: Search[] = [{ lying, aside: [...stock, ...waste] }];
  for (let table = open.pop(); table !== undefined && seen.size < PATIENCE; table = open.pop()) {
    if (isWon(table)) return true;
    const { lying: left, aside } = table;
    for (const taken of takings(left, aside)) {
      const after = { lying: left.map(id => (id !== null && taken.includes(id) ? null : id)), aside: aside.filter(id => !taken.includes(id)) };
      const name = nameOf(after);
      if (seen.has(name)) continue;
      seen.add(name);
      open.push(after);
    }
  }
  return false;
}

export function dealt(shuffle: Shuffle): number[] {
  for (;;) {
    const deck = shuffle(CARDS);
    if (isSolvable(raised(deck))) return deck;
  }
}
