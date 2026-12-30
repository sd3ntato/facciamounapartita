import { DECK, isPlain, KING, type Plain, type Suit } from '../game/french.ts';

export const COLUMNS = 10;
const LONG_COLUMNS = 4;
const LONG = 6;
const SHORT = 5;
const LYING = LONG_COLUMNS * LONG + (COLUMNS - LONG_COLUMNS) * SHORT;

export const LEVELS = [1, 2, 4] as const;
export type Level = (typeof LEVELS)[number];

export interface Column {
  readonly cards: readonly number[];
  readonly covered: number;
}

export interface Spider {
  readonly level: Level;
  readonly columns: readonly Column[];
  readonly stock: readonly number[];
  readonly done: readonly number[];
}

export interface Move {
  readonly from: number;
  readonly count: number;
  readonly to: number;
}

const STOCK = COLUMNS;
export const DEAL: Move = { from: STOCK, count: COLUMNS, to: STOCK };

const PLAINS: readonly Plain[] = DECK.filter(isPlain);
export const CARDS: readonly number[] = PLAINS.map(({ id }) => id);

export function shownAs(id: number, level: Level): Plain {
  const held = PLAINS[id];
  if (held === undefined) throw new Error(`spider has no card ${String(id)}`);
  const suit = held.suit % level as Suit;
  const shown = PLAINS[suit * KING + held.rank - 1];
  if (shown === undefined) throw new Error(`there is no ${String(held.rank)} of suit ${String(suit)}`);
  return shown;
}

function columnOf({ columns }: Spider, index: number): Column {
  const column = columns[index];
  if (column === undefined) throw new Error(`spider has no column ${String(index)}`);
  return column;
}

function follows(level: Level, over: number, under: number): boolean {
  const [upper, lower] = [shownAs(over, level), shownAs(under, level)];
  return upper.suit === lower.suit && upper.rank === lower.rank - 1;
}

export function runOf({ level }: Pick<Spider, 'level'>, { cards, covered }: Column): number {
  let first = cards.length - 1;
  for (; first > covered; first -= 1) {
    const [under, over] = cards.slice(first - 1, first + 1);
    if (under === undefined || over === undefined || !follows(level, over, under)) break;
  }
  return cards.length - Math.max(first, 0);
}

function settled(table: Spider): Spider {
  const done = [...table.done];
  const columns = table.columns.map(column => {
    const whole = runOf(table, column) >= KING;
    const last = column.cards.at(-1);
    if (whole && last !== undefined) done.push(last);
    const cards = whole ? column.cards.slice(0, -KING) : column.cards;
    return { cards, covered: Math.min(column.covered, Math.max(0, cards.length - 1)) };
  });
  return { ...table, columns, done };
}

export function laidOut(deck: readonly number[], level: Level): Spider {
  let next = 0;
  const columns = Array.from({ length: COLUMNS }, (_, index) => {
    const size = index < LONG_COLUMNS ? LONG : SHORT;
    const cards = deck.slice(next, next + size);
    next += size;
    return { cards, covered: size - 1 };
  });
  return { level, columns, stock: deck.slice(LYING), done: [] };
}

export function dealable({ columns, stock }: Spider): boolean {
  return stock.length > 0 && (columns.every(({ cards }) => cards.length > 0) || columns.reduce((total, { cards }) => total + cards.length, 0) < COLUMNS);
}

export function fits(table: Spider, { from, count, to }: Move): boolean {
  if (from === STOCK) return dealable(table);
  if (from === to || to === STOCK) return false;
  const source = columnOf(table, from);
  if (count < 1 || count > runOf(table, source) || count > source.cards.length) return false;
  const first = source.cards.at(-count);
  const under = columnOf(table, to).cards.at(-1);
  return first !== undefined && (under === undefined || shownAs(under, table.level).rank === shownAs(first, table.level).rank + 1);
}

export function moved(table: Spider, move: Move): Spider {
  if (!fits(table, move)) throw new Error(`${String(move.count)} cards of column ${String(move.from)} cannot go to ${String(move.to)}`);
  if (move.from === STOCK) {
    const columns = table.columns.map(({ cards, covered }, index) => ({ cards: [...cards, ...table.stock.slice(index, index + 1)], covered }));
    return settled({ ...table, columns, stock: table.stock.slice(COLUMNS) });
  }
  const lifted = columnOf(table, move.from).cards.slice(-move.count);
  return settled({
    ...table,
    columns: table.columns.map(({ cards, covered }, index) => ({
      cards: index === move.from ? cards.slice(0, -move.count) : index === move.to ? [...cards, ...lifted] : cards,
      covered,
    })),
  });
}

function worth(table: Spider, { from, count, to }: Move): number {
  const first = columnOf(table, from).cards.at(-count);
  const target = columnOf(table, to);
  const under = target.cards.at(-1);
  if (under === undefined || first === undefined) return 0;
  return follows(table.level, first, under) ? KING + runOf(table, target) : 1;
}

export function bestMove(table: Spider, from: number, count: number): Move | null {
  const whole = columnOf(table, from).cards.length === count;
  const moves = table.columns.map((_, to) => ({ from, count, to }))
    .filter(move => fits(table, move) && !(whole && columnOf(table, move.to).cards.length === 0));
  return moves.reduce<Move | null>((best, move) => (best === null || worth(table, move) > worth(table, best) ? move : best), null);
}

export function isWon({ done }: Pick<Spider, 'done'>): boolean {
  return done.length === CARDS.length / KING;
}

export function isStuck(table: Spider): boolean {
  return !isWon(table) && !dealable(table) && table.columns.every((column, from) =>
    Array.from({ length: Math.min(runOf(table, column), column.cards.length) }, (_, index) => index + 1).every(count => bestMove(table, from, count) === null));
}
