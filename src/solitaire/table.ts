import { card, DECK, RANKS } from '../game/neapolitan.ts';

const SIZES = [5, 5, 4, 4, 5, 5, 4, 4] as const;
const ACE = 1;
export const PILES = SIZES.length;

export interface Table {
  readonly rows: readonly (readonly number[])[];
  readonly piles: readonly number[];
}

export interface Move {
  readonly from: number;
  readonly to: number;
}

export const DEALT: readonly number[] = DECK.filter(({ rank }) => rank !== ACE).map(({ id }) => id);

export function laidOut(deck: readonly number[]): Table {
  let next = 0;
  const rows = SIZES.map(size => {
    const row = deck.slice(next, next + size);
    next += size;
    return row;
  });
  return { rows, piles: [ACE, ACE, ACE, ACE] };
}

export function outer({ rows }: Table, row: number): number | null {
  return rows[row]?.at(-1) ?? null;
}

export function fits(table: Table, { from, to }: Move): boolean {
  const id = outer(table, from);
  if (id === null || from === to) return false;
  const { suit, rank } = card(id);
  if (to === PILES) return table.piles[suit] === rank - 1;
  if (table.rows[to] === undefined) return false;
  const under = outer(table, to);
  return under === null || (card(under).suit === suit && Math.abs(card(under).rank - rank) === 1);
}

export function moved(table: Table, move: Move): Table {
  const id = outer(table, move.from);
  if (id === null || !fits(table, move)) throw new Error(`the card of row ${String(move.from)} cannot go to ${String(move.to)}`);
  return {
    rows: table.rows.map((row, index) => (index === move.from ? row.slice(0, -1) : index === move.to ? [...row, id] : row)),
    piles: table.piles.map((rank, suit) => (move.to === PILES && suit === card(id).suit ? rank + 1 : rank)),
  };
}

export function bestMove(table: Table, from: number): Move | null {
  const moves = [PILES, ...table.rows.keys()].map(to => ({ from, to })).filter(move => fits(table, move));
  const useful = moves.filter(({ to }) => outer(table, to) !== null || to === PILES);
  return useful[0] ?? ((table.rows[from]?.length ?? 0) > 1 ? moves[0] ?? null : null);
}

export function isWon({ piles }: Table): boolean {
  return piles.every(rank => rank === RANKS);
}

export function isStuck(table: Table): boolean {
  return !isWon(table) && table.rows.every((_, from) => bestMove(table, from) === null);
}
