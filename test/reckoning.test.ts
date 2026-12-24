import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blankSheet, isBlank, record, reopen, type Round, type Tally, totalsOf, winnerOf, worth } from '../src/burraco/reckoning.ts';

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
    record(sheet);
  }
  sheet.draft = worthy(300, 0);
  reopen(sheet);
  reopen(sheet);
  assert.equal(worth(sheet.draft[0]), 100);
  sheet.draft[0].laid = 150;
  for (const expected of [200, 300]) {
    record(sheet);
    assert.equal(worth(sheet.draft[0]), expected);
  }
  record(sheet);
  assert.deepEqual(totalsOf(sheet.rounds), [650, 0]);
  assert.equal(isBlank(sheet.draft), true);
  assert.throws(() => { reopen(blankSheet(['', ''])); });
});

test('an older round emptied while correcting is dropped, and the later ones come back', () => {
  const sheet = blankSheet(['', '']);
  for (const points of [100, 200, 300]) {
    sheet.draft = worthy(points, 0);
    record(sheet);
  }
  reopen(sheet);
  reopen(sheet);
  sheet.draft[0].laid = 0;
  record(sheet);
  assert.equal(worth(sheet.draft[0]), 300);
  record(sheet);
  assert.deepEqual(totalsOf(sheet.rounds), [400, 0]);
});
