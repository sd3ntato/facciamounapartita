import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dealt } from '../src/client/scala40/dealt.ts';
import { newGame } from '../src/scala40/deal.ts';
import { discard } from '../src/scala40/discard.ts';
import { draw, take } from '../src/scala40/draw.ts';
import { tableView } from '../src/scala40/table.ts';
import { shuffled } from '../src/game/random.ts';

test('the cards are dealt when a game starts and when a new hand follows the scores', () => {
  const start = tableView(newGame(4, false, shuffled), 0);
  assert.equal(dealt(null, start), true);
  assert.equal(dealt({ ...start, phase: 'scored', outcome: { closer: null, penalties: [] } }, start), true);
});

test('nothing is dealt on a repaint, when a taken card goes back or in the middle of a hand', () => {
  const game = newGame(2, false, shuffled);
  const start = tableView(game, 0);
  assert.equal(dealt(start, start), false);
  assert.equal(dealt(null, null), false);
  const taken = structuredClone(game);
  take(taken, 0);
  assert.equal(dealt(tableView(taken, 0), start), false);
  draw(game, 0);
  assert.equal(dealt(null, tableView(game, 0)), false);
  discard(game, 0, game.players[0]?.hand[0] ?? -1);
  assert.equal(dealt(null, tableView(game, 1)), false);
});
