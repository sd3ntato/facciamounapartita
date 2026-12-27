import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shuffledAs } from '../src/game/random.ts';
import { CARDS, dealt, fits, goes, isSolvable, isStuck, isWon, moved, type Pyramid, raised, reachable, TURN, uncovered } from '../src/solitaire/pyramid.ts';

const EMPTY: readonly null[] = Array.from({ length: 28 }, () => null);

function lying(places: Record<number, number>, stock: number[], waste: number[]): Pyramid {
  return { lying: EMPTY.map((none, place) => places[place] ?? none), stock, waste };
}

test('twenty-eight cards make the pyramid, only the bottom row is free, and the first of the stock is turned', () => {
  const table = raised(CARDS);
  assert.deepEqual([table.lying.length, table.stock.length, table.waste.length], [28, 11, 1]);
  assert.deepEqual(uncovered(table.lying), table.lying.slice(21));
  assert.deepEqual(uncovered(lying({ 0: 5, 1: 6 }, [], []).lying), [6]);
});

test('two cards go when they make ten, a king goes alone', () => {
  assert.deepEqual([goes([0, 8]), goes([4, 14]), goes([9]), goes([4, 4]), goes([0, 1]), goes([8]), goes([])], [true, true, true, false, false, false, false]);
});

test('only free cards and the turned one are taken', () => {
  const table = lying({ 0: 8, 1: 6 }, [1], [2, 0]);
  assert.deepEqual(reachable(table), [6, 0]);
  assert.equal(fits(table, [8, 0]), false);
  const turned = moved(table, TURN);
  assert.deepEqual([turned.stock, turned.waste], [[], [2, 0, 1]]);
  const again = moved(turned, TURN);
  assert.deepEqual([again.waste, again.stock], [[2], [1, 0]]);
  const taken = moved(again, [6, 2]);
  assert.deepEqual([taken.lying[1], taken.waste, uncovered(taken.lying)], [null, [], [8]]);
  assert.throws(() => moved(table, [6, 2]));
  assert.throws(() => moved(lying({ 0: 8 }, [], [0]), TURN));
});

test('it is won with an empty pyramid, and stuck when nothing can ever go', () => {
  assert.deepEqual([isWon(lying({}, [1], [])), isStuck(lying({}, [1], []))], [true, false]);
  assert.deepEqual([isStuck(lying({ 0: 8 }, [1, 2], [])), isStuck(lying({ 0: 8 }, [0, 2], []))], [true, false]);
  assert.deepEqual([isSolvable(lying({ 0: 8, 1: 0 }, [], [])), isSolvable(lying({ 0: 8, 1: 7 }, [1], [0]))], [false, true]);
});

test('nothing goes any more once it is won', () => {
  const table = lying({}, [1], [9]);
  assert.deepEqual([reachable(table), fits(table, TURN), fits(table, [9])], [[], false, false]);
});

test('every dealt pyramid can be won', () => {
  for (let index = 0; index < 20; index += 1) {
    let round = 0;
    const deck = dealt(items => shuffledAs(items, `${String(index)}-${String(round += 1)}`));
    assert.deepEqual([...deck].sort((one, other) => one - other), CARDS);
    assert.equal(isSolvable(raised(deck)), true);
  }
});
