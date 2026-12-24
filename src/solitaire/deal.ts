import type { Shuffle } from '../game/random.ts';
import { bestMove, DEALT, fits, isWon, laidOut, type Move, moved, outer, PILES, type Table } from './table.ts';

const PATIENCE = 2000;

function collected(table: Table): Table {
  const from = table.rows.findIndex((_, row) => fits(table, { from: row, to: PILES }));
  return from === -1 ? table : collected(moved(table, { from, to: PILES }));
}

function nextMoves(table: Table): Move[] {
  const empty = table.rows.findIndex(row => row.length === 0);
  return table.rows.flatMap((_, from) => (bestMove(table, from) === null ? [] : [...table.rows.keys()].map(to => ({ from, to }))))
    .filter(move => fits(table, move) && (outer(table, move.to) !== null || (move.to === empty && (table.rows[move.from]?.length ?? 0) > 1)));
}

function nameOf({ rows }: Table): string {
  return rows.map(row => row.join()).sort().join('/');
}

export function isSolvable(start: Table): boolean {
  const seen = new Set<string>();
  const open = [collected(start)];
  for (let table = open.pop(); table !== undefined && seen.size < PATIENCE; table = open.pop()) {
    if (isWon(table)) return true;
    for (const move of nextMoves(table)) {
      const after = collected(moved(table, move));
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
    const deck = shuffle(DEALT);
    if (isSolvable(laidOut(deck))) return deck;
  }
}
