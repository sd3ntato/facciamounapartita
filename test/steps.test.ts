import assert from 'node:assert/strict';
import test from 'node:test';
import { sameCards } from '../src/game/steps.ts';

const STAGED = { hand: [1, 2, 3], draft: [{ cards: [1], at: { x: 1, y: 1 } }], places: [] };

test('moving a group on the table is not a step to undo, playing a card is', () => {
  assert.ok(sameCards(STAGED, { ...STAGED, draft: [{ cards: [1], at: { x: 5, y: 5 } }], places: [{ x: 2, y: 2 }] }));
  assert.ok(!sameCards(STAGED, { ...STAGED, draft: [] }));
  assert.ok(!sameCards(STAGED, { ...STAGED, hand: [1, 2] }));
});
