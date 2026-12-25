import assert from 'node:assert/strict';
import test from 'node:test';
import { attempted, drafted } from '../src/client/attempts.ts';
import { meant, type Tap } from '../src/client/tapping.ts';
import type { TableView } from '../src/scala40/table.ts';

const CARD: Tap = { at: 0, zone: 'hand', card: '5' };

test('a tap says whether cards are chosen one after the other or sent somewhere', () => {
  assert.deepEqual(meant(null, CARD, true, false), ['picked', 'early']);
  assert.deepEqual(meant(CARD, { ...CARD, at: 900 }, true, true), ['picked']);
  assert.deepEqual(meant(CARD, { ...CARD, at: 900, card: '6' }, true, true), ['picked', 'several']);
  assert.deepEqual(meant(CARD, { ...CARD, at: 9000, card: '6' }, true, true), ['picked']);
  for (const zone of ['table', 'pile'] as const) assert.deepEqual(meant(CARD, { at: 900, zone, card: null }, true, false), ['aimed']);
  assert.deepEqual(meant(CARD, { at: 900, zone: 'pile', card: null }, false, false), []);
  assert.deepEqual(meant(CARD, { at: 900, zone: 'stock', card: null }, true, false), []);
  assert.deepEqual(meant(CARD, { at: 9000, zone: 'table', card: null }, true, false), []);
  assert.deepEqual(meant(null, { at: 900, zone: 'table', card: null }, true, false), []);
});

test('an attempt keeps the cards and what they were put on', () => {
  const table = { melds: [{ kind: 'run', suit: 0, start: 9, cards: [8, 9, 10] }], draft: [{ key: 1, cards: [1, 2, 3], at: { x: 0, y: 0 } }, { key: 2, cards: [4], at: { x: 0, y: 0 } }] } as unknown as TableView;
  assert.equal(attempted({ type: 'attach', meld: 0, cards: [6] }, table), 'attach 6 > 8 9 10');
  assert.equal(attempted({ type: 'swap', meld: 0, card: 7 }, table), 'swap 7 > 8 9 10');
  assert.equal(attempted({ type: 'attach', meld: 4, cards: [6] }, table), 'attach 6 > ?');
  assert.equal(attempted({ type: 'discard', card: 6 }, table), null);
  assert.equal(drafted(table), 'draft 1 2 3 / 4');
  assert.equal(drafted({ ...table, draft: [] }), null);
});
