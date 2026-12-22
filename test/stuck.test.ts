import assert from 'node:assert/strict';
import test from 'node:test';
import { discard } from '../src/scala40/discard.ts';
import type { Meld } from '../src/scala40/meld.ts';
import type { Game } from '../src/scala40/state.ts';
import { card, CLUBS, DIAMONDS, HEARTS, JOKER, OTHER_JOKER, playingGame, seated, SPADES } from './support.ts';

const NINES: Meld = { kind: 'set', rank: 9, cards: [SPADES, HEARTS, DIAMONDS, CLUBS].map(suit => card(9, suit)) };
const TENS: Meld = { kind: 'set', rank: 10, cards: [SPADES, HEARTS, DIAMONDS].map(suit => card(10, suit)) };

function closing(melds: Meld[], waiting: number[]): Game {
  const game = playingGame([seated([JOKER, card(2, CLUBS)], true), seated(waiting, true)], [card(3, CLUBS)], []);
  game.melds = melds;
  discard(game, 0, card(2, CLUBS));
  return game;
}

test('a hand nobody can close any more ends and everyone counts their cards', () => {
  const game = closing([NINES], [OTHER_JOKER]);
  assert.deepEqual([game.phase, game.outcome], ['scored', { closer: null, penalties: [25, 25] }]);
});

test('a hand goes on while a meld can grow or a player can still make one', () => {
  assert.equal(closing([NINES, TENS], [OTHER_JOKER]).phase, 'draw');
  assert.equal(closing([NINES], [OTHER_JOKER, card(4, HEARTS), card(5, HEARTS)]).phase, 'draw');
});
