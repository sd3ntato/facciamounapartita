import assert from 'node:assert/strict';
import test from 'node:test';
import { answered, awaitDraft, overtaken } from '../src/client/laying/awaiting.ts';
import type { Draft } from '../src/game/laid.ts';

const AT = { x: 0.5, y: 0.5 };
const first: Draft[] = [{ key: 0, cards: [1], at: AT }];
const second: Draft[] = [...first, { key: 1, cards: [2], at: AT }];

test('an answer to an earlier move does not undo the ones made since', () => {
  answered([]);
  awaitDraft(first);
  awaitDraft(second);
  assert.deepEqual([overtaken([]), overtaken(first), overtaken(second)], [true, true, false]);
});

test('a table nobody asked for is taken as it is', () => {
  answered([]);
  awaitDraft(first);
  assert.equal(overtaken(second), false);
  answered(second);
  assert.equal(overtaken(first), false);
});

test('a card laid right after another left its group stays when the answer about the first comes', () => {
  const later: Draft[] = [{ key: 1, cards: [2], at: AT }];
  answered(first);
  awaitDraft([]);
  awaitDraft(later);
  assert.deepEqual([overtaken([]), overtaken(later)], [true, false]);
});
