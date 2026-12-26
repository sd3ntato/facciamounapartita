import assert from 'node:assert/strict';
import test from 'node:test';
import type { Thrown } from '../src/game/trick.ts';
import type { AnyView } from '../src/views.ts';
import { follow, undone, wentBack } from '../src/client/trail.ts';

function seen(past: number, turn: number, trick: readonly Thrown[], taker: number | null): AnyView {
  return {
    you: 0, size: 2, quick: false, daily: null, cup: null, past, seats: [],
    table: { game: 'briscola', phase: taker === null ? 'play' : 'taken', turn, players: [], hand: [], stock: 30, trump: 1, trick, taker, outcome: null, ready: [] },
  };
}

test('the page knows who played and who took the cards of the plays that are undone', () => {
  const led = seen(0, 0, [{ seat: 1, card: 7 }], null);
  const taken = seen(1, 0, [{ seat: 1, card: 7 }, { seat: 0, card: 9 }], 1);
  const views = [seen(0, 1, [], null), led, taken, seen(1, 1, [], null), seen(1, 0, [{ seat: 1, card: 4 }], null)];
  views.forEach((view, at) => { follow(views[at - 1] ?? null, view); });
  const gone = undone(0);
  assert.deepEqual([...gone.keys()].sort((a, b) => a - b), [4, 7, 9]);
  assert.deepEqual([gone.get(7)?.seat, gone.get(7)?.taker, gone.get(9)?.seat, gone.get(9)?.taker, gone.get(4)?.taker], [1, 1, 0, 1, null]);
  assert.equal(undone(0).size, 0);
});

test('fewer plays behind mean a step back, unless the hand before was over', () => {
  const later = seen(3, 0, [], null);
  assert.ok(wentBack(later, seen(1, 0, [], null)));
  assert.ok(!wentBack(later, seen(4, 0, [], null)));
  assert.ok(later.table?.game === 'briscola');
  assert.ok(!wentBack({ ...later, table: { ...later.table, outcome: { points: [61, 59], winners: [0] } } }, seen(0, 0, [], null)));
});
