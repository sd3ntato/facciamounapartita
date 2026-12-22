import assert from 'node:assert/strict';
import test from 'node:test';
import { makeMeld } from '../src/scala40/combine.ts';
import { meldPoints } from '../src/scala40/meld.ts';
import { card, CLUBS, DIAMONDS, HEARTS, JOKER, OTHER_JOKER, SPADES, twin } from './support.ts';

test('a set needs three or four ranks of distinct suits', () => {
  assert.deepEqual(makeMeld([card(7, SPADES), card(7, HEARTS), card(7, DIAMONDS)]), {
    kind: 'set', rank: 7, cards: [card(7, SPADES), card(7, HEARTS), card(7, DIAMONDS)],
  });
  assert.equal(makeMeld([card(7, SPADES), twin(7, SPADES), card(7, HEARTS)]), null);
  assert.equal(makeMeld([card(7, SPADES), card(7, HEARTS), card(7, DIAMONDS), card(7, CLUBS), JOKER]), null);
  assert.equal(makeMeld([card(7, SPADES), JOKER, OTHER_JOKER]), null);
});

test('an ace runs low or high but never wraps', () => {
  assert.equal(makeMeld([card(1, HEARTS), card(2, HEARTS), card(3, HEARTS)])?.kind, 'run');
  assert.deepEqual(makeMeld([card(12, HEARTS), card(13, HEARTS), card(1, HEARTS)]), {
    kind: 'run', suit: HEARTS, start: 12, cards: [card(12, HEARTS), card(13, HEARTS), card(1, HEARTS)],
  });
  assert.equal(makeMeld([card(13, HEARTS), card(1, HEARTS), card(2, HEARTS)]), null);
});

test('a joker fills a gap or extends a run upwards', () => {
  assert.deepEqual(makeMeld([card(7, HEARTS), JOKER, card(5, HEARTS)]), {
    kind: 'run', suit: HEARTS, start: 5, cards: [card(5, HEARTS), JOKER, card(7, HEARTS)],
  });
  assert.deepEqual(makeMeld([card(5, HEARTS), card(6, HEARTS), JOKER]), {
    kind: 'run', suit: HEARTS, start: 5, cards: [card(5, HEARTS), card(6, HEARTS), JOKER],
  });
  assert.equal(makeMeld([card(5, HEARTS), JOKER, OTHER_JOKER]), null);
  assert.equal(makeMeld([card(5, HEARTS), card(6, SPADES), card(7, HEARTS)]), null);
});

test('melds are worth the cards they stand for', () => {
  const points = (ids: number[]): number => {
    const laid = makeMeld(ids);
    assert.ok(laid);
    return meldPoints(laid);
  };
  assert.equal(points([card(1, HEARTS), card(2, HEARTS), card(3, HEARTS)]), 6);
  assert.equal(points([card(12, HEARTS), card(13, HEARTS), card(1, HEARTS)]), 31);
  assert.equal(points([card(1, HEARTS), card(1, SPADES), card(1, CLUBS)]), 33);
  assert.equal(points([card(5, HEARTS), JOKER, card(7, HEARTS)]), 18);
});
