import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shuffledAs } from '../src/game/random.ts';
import { dealt, isSolvable } from '../src/solitaire/deal.ts';
import { bestMove, DEALT, fits, isStuck, isWon, laidOut, moved, PILES, type Table } from '../src/solitaire/table.ts';

const EMPTY: readonly number[][] = [[], [], [], [], [], [], [], []];

function lying(rows: Record<number, number[]>, piles: number[]): Table {
  return { rows: EMPTY.map((row, index) => rows[index] ?? row), piles };
}

test('the aces start in the middle and the other cards are all dealt', () => {
  const { rows, piles } = laidOut(DEALT);
  assert.deepEqual(rows.map(row => row.length), [5, 5, 4, 4, 5, 5, 4, 4]);
  assert.equal(new Set(rows.flat()).size, 36);
  assert.deepEqual(piles, [1, 1, 1, 1]);
});

test('a card goes on its suit one up or one down, on its pile in order, and anywhere empty', () => {
  const table = lying({ 0: [5], 1: [6], 2: [4], 3: [15], 4: [1] }, [1, 1, 1, 1]);
  assert.equal(fits(table, { from: 0, to: 1 }), true);
  assert.equal(fits(table, { from: 0, to: 2 }), true);
  assert.equal(fits(table, { from: 0, to: 3 }), false);
  assert.equal(fits(table, { from: 0, to: 5 }), true);
  assert.equal(fits(table, { from: 0, to: 0 }), false);
  assert.equal(fits(table, { from: 5, to: 0 }), false);
  assert.equal(fits(table, { from: 0, to: PILES }), false);
  assert.deepEqual(bestMove(table, 4), { from: 4, to: PILES });
  assert.deepEqual(moved(table, { from: 4, to: PILES }).piles, [2, 1, 1, 1]);
  assert.throws(() => moved(table, { from: 0, to: 3 }));
});

test('a solitaire is won with four kings and stuck without useful moves', () => {
  assert.equal(isWon(lying({}, [10, 10, 10, 10])), true);
  assert.equal(isStuck(lying({}, [10, 10, 10, 10])), false);
  assert.equal(isStuck(lying({ 0: [9] }, [8, 10, 10, 10])), true);
  assert.equal(isSolvable(lying({ 0: [9, 8] }, [8, 10, 10, 10])), true);
  assert.equal(isSolvable(lying({ 0: [2, 15], 1: [12, 25], 2: [22, 35], 3: [32, 5], 4: [1, 17], 5: [11, 27], 6: [21, 37], 7: [31, 7] }, [1, 1, 1, 1])), false);
});

test('every dealt solitaire can be won', () => {
  for (let index = 0; index < 20; index += 1) {
    let round = 0;
    const deck = dealt(items => shuffledAs(items, `${String(index)}-${String(round += 1)}`));
    assert.deepEqual([...deck].sort((one, other) => one - other), DEALT);
    assert.equal(isSolvable(laidOut(deck)), true);
  }
});
