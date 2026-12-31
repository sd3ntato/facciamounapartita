import { invalid } from '../game/errors.ts';
import { type Shuffle, shufflesOf } from '../game/random.ts';
import * as napoleon from './deal.ts';
import * as pyramid from './pyramid.ts';
import * as spider from './spider.ts';
import * as rows from './table.ts';
import { dealt as dealtSpider } from './winnable.ts';

export interface Puzzle<Table, Move> {
  readonly cards: readonly number[];
  readonly dealt: (shuffle: Shuffle) => number[];
  readonly laidOut: (deck: readonly number[]) => Table;
  readonly fits: (table: Table, move: Move) => boolean;
  readonly moved: (table: Table, move: Move) => Table;
  readonly isWon: (table: Table) => boolean;
  readonly isStuck: (table: Table) => boolean;
  readonly written: (move: Move) => string;
  readonly read: (text: string) => Move;
}

const BASE = 36;
const PAIR = 2;
const DIGITS = /^[0-9a-z]*$/u;

function digits(text: string, length: number): number[] {
  if (text.length !== length || !DIGITS.test(text)) throw invalid();
  return Array.from({ length }, (_, index) => parseInt(text.charAt(index), BASE));
}

export const NAPOLEON: Puzzle<rows.Table, rows.Move> = {
  cards: rows.DEALT,
  dealt: napoleon.dealt,
  laidOut: rows.laidOut,
  fits: rows.fits,
  moved: rows.moved,
  isWon: rows.isWon,
  isStuck: rows.isStuck,
  written: ({ from, to }) => `${String(from)}${String(to)}`,
  read: text => {
    const [from = 0, to = 0] = digits(text, 2);
    return { from, to };
  },
};

export const PYRAMID: Puzzle<pyramid.Pyramid, pyramid.Move> = {
  cards: pyramid.CARDS,
  dealt: pyramid.dealt,
  laidOut: pyramid.raised,
  fits: pyramid.fits,
  moved: pyramid.moved,
  isWon: pyramid.isWon,
  isStuck: pyramid.isStuck,
  written: move => move.map(id => id.toString(BASE).padStart(PAIR, '0')).join(''),
  read: text => Array.from({ length: Math.ceil(text.length / PAIR) }, (_, index) => {
    const [tens = 0, units = 0] = digits(text.slice(index * PAIR, (index + 1) * PAIR), PAIR);
    return tens * BASE + units;
  }),
};

export function spiderOf(level: spider.Level): Puzzle<spider.Spider, spider.Move> {
  return {
    cards: spider.CARDS,
    dealt: shuffle => dealtSpider(shuffle, level),
    laidOut: deck => spider.laidOut(deck, level),
    fits: spider.fits,
    moved: spider.moved,
    isWon: spider.isWon,
    isStuck: spider.isStuck,
    written: ({ from, count, to }) => [from, count, to].map(part => part.toString(BASE)).join(''),
    read: text => {
      const [from = 0, count = 0, to = 0] = digits(text, 3);
      return { from, count, to };
    },
  };
}

export const SOLITAIRES = ['solitaire', 'pyramid', 'spider-1', 'spider-2', 'spider-4'] as const;
export type SolitaireName = (typeof SOLITAIRES)[number];

const SPIDERS: Readonly<Record<spider.Level, SolitaireName>> = { 1: 'spider-1', 2: 'spider-2', 4: 'spider-4' };

export function spiderName(level: spider.Level): SolitaireName {
  return SPIDERS[level];
}

const SEPARATOR = '.';

export function writtenMoves<T, M>(puzzle: Puzzle<T, M>, moves: readonly M[]): string {
  return moves.map(puzzle.written).join(SEPARATOR);
}

export function deckOfDay<T, M>({ dealt }: Puzzle<T, M>, name: SolitaireName, day: string): number[] {
  return dealt(shufflesOf(`${name} ${day}`));
}

function replayed<T, M>(puzzle: Puzzle<T, M>, name: SolitaireName, day: string, text: string): number | null {
  const moves = text.split(SEPARATOR).map(puzzle.read);
  let table = puzzle.laidOut(deckOfDay(puzzle, name, day));
  for (const move of moves) {
    if (puzzle.isWon(table) || !puzzle.fits(table, move)) return null;
    table = puzzle.moved(table, move);
  }
  return puzzle.isWon(table) ? moves.length : null;
}

export function movesToWin(name: SolitaireName, day: string, text: string): number | null {
  switch (name) {
    case 'solitaire': return replayed(NAPOLEON, name, day, text);
    case 'pyramid': return replayed(PYRAMID, name, day, text);
    case 'spider-1': return replayed(spiderOf(1), name, day, text);
    case 'spider-2': return replayed(spiderOf(2), name, day, text);
    case 'spider-4': return replayed(spiderOf(4), name, day, text);
  }
}
