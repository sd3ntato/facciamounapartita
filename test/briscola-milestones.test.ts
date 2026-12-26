import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newGame } from '../src/briscola/deal.ts';
import { type TableView, tableView } from '../src/briscola/table.ts';
import { reachedGame as reached } from '../src/client/milestones.ts';
import type { AnyView } from '../src/views.ts';
import { shuffled } from '../src/game/random.ts';

const TABLE = tableView(newGame(2, shuffled), 0);

function finished(winners: number[]): TableView {
  return { ...TABLE, phase: 'over', outcome: { points: [60, 60], winners } };
}

test('the end of a game tells its result, and a rematch counts as a game started', () => {
  const view: AnyView = { you: 0, size: 2, quick: false, daily: null, cup: null, past: 0, seats: [{ name: 'Anna', online: true, bot: false, covered: false, profile: null }, { name: 'Bot', online: true, bot: true, covered: false, profile: null }], table: TABLE };
  for (const [winners, detail] of [[[0], 'vinta'], [[1], 'persa'], [[], 'pari']] as const) assert.deepEqual(reached(TABLE, finished([...winners]), view), [{ kind: 'over', detail, people: 1 }]);
  assert.deepEqual(reached(finished([0]), TABLE, view), [{ kind: 'started', detail: '1 persone, 1 bot', people: 1 }]);
  assert.deepEqual([reached(TABLE, TABLE, view), reached(finished([0]), finished([0]), view)], [[], []]);
});
