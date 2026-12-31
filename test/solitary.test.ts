import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GameError } from '../src/game/errors.ts';
import { deckOfDay, movesToWin, NAPOLEON, PYRAMID, SOLITAIRES, spiderOf, writtenMoves } from '../src/solitaire/puzzle.ts';
import { bestMove, fits, isWon, type Move, moved, PILES, type Table } from '../src/solitaire/table.ts';

const DAY = '2026-12-31';

function solved(start: Table): Move[] {
  const seen = new Set<string>();
  const open: { readonly table: Table; readonly moves: readonly Move[] }[] = [{ table: start, moves: [] }];
  for (let held = open.pop(); held !== undefined; held = open.pop()) {
    const { table, moves } = held;
    if (isWon(table)) return [...moves];
    const rows = [...table.rows.keys()];
    for (const move of rows.flatMap(from => [...rows, PILES].map(to => ({ from, to }))).filter(move => fits(table, move) && bestMove(table, move.from) !== null)) {
      const after = moved(table, move);
      const name = after.rows.map(row => row.join()).sort().join('/');
      if (seen.has(name)) continue;
      seen.add(name);
      open.push({ table: after, moves: [...moves, move] });
    }
  }
  throw new Error('the deal of the day cannot be won');
}

test('the solitaire of the day is the same for everybody and changes with the day', () => {
  for (const name of SOLITAIRES.slice(0, 1)) assert.deepEqual(deckOfDay(NAPOLEON, name, DAY), deckOfDay(NAPOLEON, name, DAY));
  assert.notDeepEqual(deckOfDay(NAPOLEON, 'solitaire', DAY), deckOfDay(NAPOLEON, 'solitaire', '2027-01-01'));
  assert.notDeepEqual(deckOfDay(spiderOf(1), 'spider-1', DAY), deckOfDay(spiderOf(1), 'spider-1', '2027-01-01'));
});

test('a won match is counted from its written moves, and nothing else is', () => {
  const moves = solved(NAPOLEON.laidOut(deckOfDay(NAPOLEON, 'solitaire', DAY)));
  const written = writtenMoves(NAPOLEON, moves);
  assert.equal(movesToWin('solitaire', DAY, written), moves.length);
  assert.equal(movesToWin('solitaire', DAY, writtenMoves(NAPOLEON, moves.slice(0, -1))), null);
  assert.equal(movesToWin('solitaire', '2027-01-01', written), null);
});

test('every kind of move is read as it was written', () => {
  for (const move of [[], [9], [3, 35], [39, 0]]) assert.deepEqual(PYRAMID.read(PYRAMID.written(move)), move);
  for (const move of [{ from: 10, count: 10, to: 10 }, { from: 0, count: 13, to: 9 }]) assert.deepEqual(spiderOf(4).read(spiderOf(4).written(move)), move);
  assert.throws(() => NAPOLEON.read('1'), GameError);
});
