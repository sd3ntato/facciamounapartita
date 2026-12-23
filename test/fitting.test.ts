import assert from 'node:assert/strict';
import test from 'node:test';
import { fitting } from '../src/client/laying/fitting.ts';
import { makeMeld as burraco } from '../src/burraco/meld.ts';
import { makeMeld as scala40 } from '../src/scala40/combine.ts';
import { card, CLUBS, DIAMONDS, HEARTS, SPADES } from './support.ts';

const AT = { x: 0, y: 0 };

test('only the groups that make no meld go back to the hand', () => {
  const run = { key: 0, cards: [card(10, CLUBS), card(11, CLUBS), card(12, CLUBS)], at: AT };
  const mixed = { key: 1, cards: [card(4, HEARTS), card(12, HEARTS), card(11, DIAMONDS)], at: AT };
  const short = { key: 2, cards: [card(13, SPADES), card(13, HEARTS)], at: AT };
  for (const make of [scala40, burraco]) {
    assert.deepEqual(fitting([run, mixed, short], make), [run]);
    assert.deepEqual(fitting([run], make), [run]);
  }
});
