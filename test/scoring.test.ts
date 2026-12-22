import assert from 'node:assert/strict';
import test from 'node:test';
import { discard } from '../src/scala40/discard.ts';
import { card, CLUBS, HEARTS, JOKER, playingGame, seated, SPADES } from './support.ts';

test('discarding the last card closes the hand and scores the others', () => {
  const loser = seated([card(1, SPADES), card(13, HEARTS), card(4, CLUBS), JOKER], true);
  const game = playingGame([seated([card(2, SPADES)], true), loser, seated([card(5, CLUBS)], true)], [], [card(9, CLUBS)]);
  discard(game, 0, card(2, SPADES));
  assert.deepEqual(game.outcome, { closer: 0, penalties: [0, 50, 5] });
  assert.equal(game.phase, 'scored');
});

test('reaching 101 knocks a player out and the last one standing wins', () => {
  const loser = seated([card(13, HEARTS)], true);
  loser.score = 95;
  const game = playingGame([seated([card(2, SPADES)], true), loser], [], [card(9, CLUBS)]);
  discard(game, 0, card(2, SPADES));
  assert.deepEqual([loser.score, loser.out, game.phase], [105, true, 'over']);
});
