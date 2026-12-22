import assert from 'node:assert/strict';
import test from 'node:test';
import { extendMeld, makeMeld, swapJoker } from '../src/scala40/combine.ts';
import type { Meld } from '../src/scala40/meld.ts';
import { card, DIAMONDS, HEARTS, JOKER, OTHER_JOKER, SPADES, twin } from './support.ts';

function laid(ids: number[]): Meld {
  const made = makeMeld(ids);
  assert.ok(made);
  return made;
}

test('cards attach at either end of a run', () => {
  const run = laid([card(5, HEARTS), card(6, HEARTS), card(7, HEARTS)]);
  assert.equal(extendMeld(run, [card(4, HEARTS), card(8, HEARTS)])?.cards.length, 5);
  assert.deepEqual(extendMeld(run, [card(4, HEARTS)]), {
    kind: 'run', suit: HEARTS, start: 4, cards: [card(4, HEARTS), card(5, HEARTS), card(6, HEARTS), card(7, HEARTS)],
  });
  assert.equal(extendMeld(run, [card(9, HEARTS)]), null);
  assert.equal(extendMeld(run, [card(8, SPADES)]), null);
});

test('a high ace closes a run and a second joker is refused', () => {
  const run = laid([card(11, HEARTS), card(12, HEARTS), card(13, HEARTS)]);
  assert.equal(extendMeld(run, [card(1, HEARTS)])?.cards.at(-1), card(1, HEARTS));
  const jokered = laid([card(5, HEARTS), JOKER, card(7, HEARTS)]);
  assert.equal(extendMeld(jokered, [OTHER_JOKER]), null);
});

test('a set grows to four distinct suits', () => {
  const set = laid([card(9, SPADES), card(9, HEARTS), card(9, DIAMONDS)]);
  assert.equal(extendMeld(set, [twin(9, HEARTS)]), null);
  assert.equal(extendMeld(set, [card(9, 3)])?.cards.length, 4);
});

test('the real card takes the place of a joker', () => {
  const run = laid([card(5, HEARTS), JOKER, card(7, HEARTS)]);
  assert.deepEqual(swapJoker(run, card(6, HEARTS))?.cards, [card(5, HEARTS), card(6, HEARTS), card(7, HEARTS)]);
  assert.equal(swapJoker(run, card(6, SPADES)), null);
  const set = laid([card(7, SPADES), card(7, HEARTS), JOKER]);
  assert.deepEqual(swapJoker(set, card(7, DIAMONDS))?.cards, [card(7, SPADES), card(7, HEARTS), card(7, DIAMONDS)]);
  assert.equal(swapJoker(set, twin(7, SPADES)), null);
});
