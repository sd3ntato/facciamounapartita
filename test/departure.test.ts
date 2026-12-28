import assert from 'node:assert/strict';
import test from 'node:test';
import { breakContinuity, previous } from '../src/client/continuity.ts';
import { departures } from '../src/client/laying/departure.ts';
import type { TableView } from '../src/scala40/table.ts';
import { type View } from './support.ts';

const TABLE: TableView = { game: 'scala40', phase: 'play', turn: 1, quick: false, players: [], hand: null, melds: [], places: [], draft: [], discard: 7, beneath: null, stock: 40, taken: null, outcome: null, winner: null, ready: [] };

function seen(table: TableView, bot: boolean): View {
  return { you: 0, size: 2, quick: false, daily: null, cup: null, past: 0, seats: [{ name: 'Anna', online: true, bot: false, covered: false, profile: null }, { name: 'Bot', online: true, bot, covered: false, profile: null }], table };
}

test('a bot lays its cards one by one and then discards', () => {
  const staged = { ...TABLE, draft: [{ key: 0, cards: [3, 4, 5], at: { x: 0.5, y: 0.2 } }] };
  assert.deepEqual(departures(seen(TABLE, true), seen(staged, true)).map(({ card, to }) => [card, to]), [[3, 'area'], [4, 'area'], [5, 'area']]);
  const passed = { ...staged, phase: 'draw' as const, turn: 0, discard: 9 };
  assert.deepEqual(departures(seen(staged, true), seen(passed, true)), [{ seat: 1, card: 9, to: 'pile' }]);
});

test('people, the first view and the draw phase move nothing', () => {
  const passed = { ...TABLE, phase: 'draw' as const, turn: 0, discard: 9 };
  assert.deepEqual(departures(seen(TABLE, false), seen(passed, false)), []);
  assert.deepEqual(departures(null, seen(passed, true)), []);
  assert.deepEqual(departures(seen({ ...TABLE, phase: 'draw' }, true), seen({ ...TABLE, discard: null }, true)), []);
});

test('a person who closes at ramino lays a hand nobody has seen yet', () => {
  const closed: TableView = { ...TABLE, game: 'ramino', phase: 'scored', melds: [{ kind: 'run', suit: 0, start: 4, cards: [3, 4, 5] }], discard: 9 };
  assert.deepEqual(departures(seen({ ...TABLE, game: 'ramino' }, false), seen(closed, false)).map(({ card, to }) => [card, to]), [[3, 'area'], [4, 'area'], [5, 'area'], [9, 'pile']]);
  assert.deepEqual(departures(seen({ ...TABLE, game: 'ramino' }, false), seen({ ...TABLE, game: 'ramino', phase: 'draw', turn: 0, discard: 9 }, false)), []);
});

test('after a reconnection the first view starts afresh', () => {
  const view = seen(TABLE, true);
  breakContinuity();
  assert.equal(previous(view), null);
  assert.equal(previous(view), view);
  breakContinuity();
  assert.equal(previous(view), null);
});
