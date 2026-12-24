import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blankRound, blankSheet, isBlank, type Round, type Tally, totalsOf, winnerOf, worth } from '../src/burraco/reckoning.ts';
import { record, reopen } from '../src/game/ledger.ts';
import { blankSheet as emptySheet, canReturn, giveBack, record as recordLosses, reopen as correct, seat, standingOf, withdraw } from '../src/scala40/reckoning.ts';
import { primieraOf } from '../src/scopa/score.ts';

const NOTHING: Tally = { clean: 0, half: 0, dirty: 0, laid: 0, held: 0, closed: false, potless: false };

function worthy(one: number, other: number): Round {
  return [{ ...NOTHING, laid: one }, { ...NOTHING, laid: other }];
}

test('a side is worth its burrachi, its cards, the closing and the missed pot', () => {
  assert.equal(worth({ clean: 1, half: 1, dirty: 2, laid: 285, held: 0, closed: true, potless: false }), 935);
  assert.equal(worth({ ...NOTHING, laid: 40, held: 75, potless: true }), -135);
});

test('the first over 2005 wins, and level totals go on', () => {
  assert.equal(winnerOf([]), null);
  assert.equal(winnerOf([worthy(2000, 100)]), null);
  assert.equal(winnerOf([worthy(1000, 2005)]), 1);
  assert.equal(winnerOf([worthy(2100, 2050)]), 0);
  assert.equal(winnerOf([worthy(2100, 2100)]), null);
});

test('correcting older rounds keeps the ones written after them', () => {
  const sheet = blankSheet(['', '']);
  for (const points of [100, 200]) {
    sheet.draft = worthy(points, 0);
    record(sheet, isBlank, blankRound);
  }
  sheet.draft = worthy(300, 0);
  reopen(sheet);
  reopen(sheet);
  assert.equal(worth(sheet.draft[0]), 100);
  sheet.draft[0].laid = 150;
  for (const expected of [200, 300]) {
    record(sheet, isBlank, blankRound);
    assert.equal(worth(sheet.draft[0]), expected);
  }
  record(sheet, isBlank, blankRound);
  assert.deepEqual(totalsOf(sheet.rounds), [650, 0]);
  assert.equal(isBlank(sheet.draft), true);
  assert.throws(() => { reopen(blankSheet(['', ''])); });
});

test('an older round emptied while correcting is dropped, and the later ones come back', () => {
  const sheet = blankSheet(['', '']);
  for (const points of [100, 200, 300]) {
    sheet.draft = worthy(points, 0);
    record(sheet, isBlank, blankRound);
  }
  reopen(sheet);
  reopen(sheet);
  sheet.draft[0].laid = 0;
  record(sheet, isBlank, blankRound);
  assert.equal(worth(sheet.draft[0]), 300);
  record(sheet, isBlank, blankRound);
  assert.deepEqual(totalsOf(sheet.rounds), [400, 0]);
});

function played(...losses: number[][]): ReturnType<typeof emptySheet> {
  const sheet = emptySheet(losses[0]?.length ?? 0, 101);
  for (const points of losses) {
    sheet.draft = { points, back: null };
    recordLosses(sheet);
  }
  return sheet;
}

test('in Scala 40 who reaches the limit is out, and the last one in wins', () => {
  assert.deepEqual(standingOf(played([0, 60, 30], [20, 0, 71])), { totals: [20, 60, 101], out: [false, false, true], winners: [] });
  assert.deepEqual(standingOf(played([0, 60, 30], [20, 41, 71])).winners, [0]);
  assert.deepEqual(standingOf(played([120, 110])).winners, [1]);
  assert.deepEqual(standingOf(emptySheet(4, 101)).winners, []);
});

test('who is out comes back at the highest score still in, and can be taken back', () => {
  const sheet = played([0, 40, 87], [101, 0, 0]);
  assert.equal(canReturn(sheet, 0), true);
  assert.equal(canReturn(sheet, 1), false);
  giveBack(sheet, 0);
  assert.deepEqual(standingOf(sheet).totals, [87, 40, 87]);
  withdraw(sheet);
  assert.deepEqual(standingOf(sheet).totals, [101, 40, 87]);
  assert.throws(() => { withdraw(sheet); });
  correct(sheet);
  assert.deepEqual(sheet.draft.points, [101, 0, 0]);
  assert.equal(canReturn(played([0, 101]), 1), false);
});

test('a primiera needs a card for each suit', () => {
  assert.equal(primieraOf([7, 7, 6, 1]), 76);
  assert.equal(primieraOf([10, 8, 9, 2]), 42);
  assert.equal(primieraOf([7, 7, 7, null]), null);
});

test('correcting a hand before a return keeps the return, at the new highest score', () => {
  const sheet = played([0, 40, 87], [101, 0, 5]);
  giveBack(sheet, 0);
  sheet.draft = { points: [4, 0, 3], back: null };
  recordLosses(sheet);
  assert.deepEqual(standingOf(sheet).totals, [96, 40, 95]);
  correct(sheet);
  correct(sheet);
  assert.deepEqual(sheet.draft.points, [101, 0, 5]);
  sheet.draft.points[2] = 6;
  recordLosses(sheet);
  assert.deepEqual(sheet.draft.points, [4, 0, 3]);
  recordLosses(sheet);
  assert.deepEqual(standingOf(sheet).totals, [97, 40, 96]);
});

test('a return that is no longer needed goes away when an older hand is corrected', () => {
  const sheet = played([0, 40, 87], [101, 0, 5]);
  giveBack(sheet, 0);
  correct(sheet);
  sheet.draft.points[0] = 10;
  recordLosses(sheet);
  assert.deepEqual(standingOf(sheet).totals, [10, 40, 92]);
  assert.equal(sheet.rounds.length, 2);
});

test('changing the number of players keeps the points already written', () => {
  const sheet = emptySheet(4, 101);
  sheet.draft.points[0] = 30;
  sheet.draft.points[3] = 12;
  seat(sheet, 3);
  seat(sheet, 5);
  assert.deepEqual(sheet.draft.points, [30, 0, 0, 0, 0]);
  assert.throws(() => { seat(sheet, 7); });
});
