import assert from 'node:assert/strict';
import test from 'node:test';
import { card, idOf } from '../src/game/french.ts';

test('a card is found by its rank and suit, and one that does not exist is refused', () => {
  const id = idOf({ rank: 13, suit: 3 });
  assert.deepEqual(card(id), { id, kind: 'plain', rank: 13, suit: 3 });
  assert.throws(() => idOf({ rank: 14, suit: 0 }));
});
