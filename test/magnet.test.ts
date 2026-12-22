import assert from 'node:assert/strict';
import { test } from 'node:test';
import { touching } from '../src/geometry.ts';
import { welcome } from '../src/client/scala40/magnet.ts';
import { makeMeld } from '../src/scala40/combine.ts';
import { card, HEARTS, JOKER, SPADES } from './support.ts';

const CARD = { x: 100, y: 100, w: 100, h: 140 };

test('a card pulls to what it touches, more to what it covers more', () => {
  assert.equal(touching(CARD, { x: 195, y: 100, w: 60, h: 80 }), 0);
  assert.equal(touching(CARD, { x: 300, y: 300, w: 60, h: 80 }), 0);
  const brushed = touching(CARD, { x: 180, y: 100, w: 60, h: 80 });
  assert.ok(brushed > 0);
  assert.ok(touching(CARD, { x: 150, y: 100, w: 60, h: 80 }) > brushed);
});

test('a meld welcomes the cards that attach and the one its joker stands for', () => {
  const run = makeMeld([card(5, SPADES), JOKER, card(7, SPADES)]);
  assert.ok(run !== null);
  assert.equal(welcome(run, card(8, SPADES)), 'meld');
  assert.equal(welcome(run, card(6, SPADES)), 'joker');
  assert.equal(welcome(run, card(6, HEARTS)), null);
});
