import assert from 'node:assert/strict';
import test from 'node:test';
import { discard } from '../src/scala40/discard.ts';
import { draw, take, undo } from '../src/scala40/draw.ts';
import { GameError } from '../src/game/errors.ts';
import { attach, meld } from '../src/scala40/play.ts';
import { stage } from '../src/game/laid.ts';
import { card, CLUBS, DIAMONDS, HEARTS, playingGame, seated, SPADES } from './support.ts';

const OPENING_HAND = [card(12, HEARTS), card(13, HEARTS), card(1, HEARTS), card(9, SPADES), card(9, HEARTS), card(9, DIAMONDS), card(2, CLUBS)];

test('drawing then discarding passes the turn', () => {
  const game = playingGame([seated([card(2, SPADES), card(7, HEARTS), card(9, CLUBS)], false), seated([card(3, SPADES)], false)], [card(4, SPADES)], [card(5, SPADES)]);
  game.phase = 'draw';
  assert.throws(() => { draw(game, 1); }, GameError);
  draw(game, 0);
  discard(game, 0, card(2, SPADES));
  assert.deepEqual([game.turn, game.phase, game.discard.at(-1)], [1, 'draw', card(2, SPADES)]);
});

test('a card taken from the discard pile must be played or put back', () => {
  const game = playingGame([seated([card(2, SPADES), card(3, SPADES)], false), seated([], false)], [], [card(9, CLUBS)]);
  game.phase = 'draw';
  game.melds = [{ kind: 'set', rank: 5, cards: [card(5, SPADES), card(5, HEARTS), card(5, DIAMONDS)] }];
  game.places = [{ x: 0.1, y: 0.1 }];
  take(game, 0);
  assert.throws(() => { discard(game, 0, card(9, CLUBS)); }, /devi usare/);
  assert.throws(() => { discard(game, 0, card(2, SPADES)); }, /devi usare/);
  game.places = [{ x: 0.9, y: 0.9 }];
  const at = { x: 0.5, y: 0.5 };
  stage(game, seated([card(9, CLUBS), card(2, SPADES), card(3, SPADES)], false), [{ key: 1, cards: [card(9, CLUBS)], at }, { key: 2, cards: [card(2, SPADES), card(3, SPADES)], at }]);
  const restored = undo(game, 0);
  assert.deepEqual([restored.phase, restored.discard, restored.players[0]?.hand.length, restored.places], ['draw', [card(9, CLUBS)], 2, [{ x: 0.9, y: 0.9 }]]);
  assert.deepEqual(restored.draft, [{ key: 2, cards: [card(2, SPADES), card(3, SPADES)], at }]);
});

test('opening needs forty points and comes before touching the table', () => {
  const short = playingGame([seated([...OPENING_HAND], false), seated([], false)], [], [card(4, CLUBS)]);
  assert.throws(() => { meld(short, 0, [OPENING_HAND.slice(3, 6)]); }, /40 punti/);
  const game = playingGame([seated([...OPENING_HAND], false), seated([], false)], [], [card(4, CLUBS)]);
  assert.throws(() => { attach(game, 0, 0, [card(9, CLUBS)]); }, /prima devi aprire/);
  meld(game, 0, [OPENING_HAND.slice(0, 3), OPENING_HAND.slice(3, 6)]);
  assert.equal(game.players[0]?.opened, true);
});

test('a player keeps one card to discard', () => {
  const game = playingGame([seated(OPENING_HAND.slice(0, 6), false), seated([], false)], [], [card(4, CLUBS)]);
  assert.throws(() => { meld(game, 0, [OPENING_HAND.slice(0, 3), OPENING_HAND.slice(3, 6)]); }, /tenere una carta/);
});
