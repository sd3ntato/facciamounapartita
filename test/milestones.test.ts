import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Milestone, milestones as anyMilestones } from '../src/client/milestones.ts';
import { ownTable } from '../src/client/scala40/laying.ts';
import { reached } from '../src/client/scala40/milestones.ts';
import { tableView } from '../src/scala40/table.ts';
import type { TableView } from '../src/scala40/table.ts';
import { card, playingGame, seated, SPADES, type View } from './support.ts';

const TABLE = tableView(playingGame([seated([card(2, SPADES)], false), seated([card(3, SPADES)], false)], [], []), 0);

function milestones(before: View | null, after: View): Milestone[] {
  return anyMilestones(before, after, (old, now, seen) => reached(ownTable(old), ownTable(now), seen));
}

function view(table: TableView | null, you: number | null = 0): View {
  return { you, size: 2, quick: false, daily: null, cup: null, past: 0, seats: [{ name: 'Anna', online: true, bot: false, covered: false, profile: null }, { name: 'Bot', online: true, bot: true, covered: false, profile: null }], table };
}

function closed(closer: number | null): TableView {
  return { ...TABLE, phase: 'scored', outcome: { closer, penalties: [0, 20] } };
}

test('a game is counted when it starts, not when the page finds it going', () => {
  assert.deepEqual(milestones(view(null), view(TABLE)), [{ kind: 'started', detail: '1 persone, 1 bot', people: 1 }]);
  assert.deepEqual(milestones(null, view(TABLE)), []);
  assert.deepEqual(milestones(view(TABLE), view(TABLE)), []);
});

test('a hand tells who closed it, without names', () => {
  for (const [closer, detail] of [[0, 'io'], [1, 'bot'], [null, 'nessuno']] as const) assert.deepEqual(milestones(view(TABLE), view(closed(closer))), [{ kind: 'hand', detail, people: 1 }]);
  assert.deepEqual(milestones(view(closed(0)), view(closed(0))), []);
});

test('the last hand also ends the game', () => {
  assert.deepEqual(milestones(view(TABLE), view({ ...closed(0), phase: 'over', winner: 0 })), [{ kind: 'hand', detail: 'io', people: 1 }, { kind: 'over', detail: 'vinta', people: 1 }]);
});

test('who only watches is not counted', () => {
  assert.deepEqual(milestones(view(null, null), view(TABLE, null)), []);
});
