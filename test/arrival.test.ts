import assert from 'node:assert/strict';
import test from 'node:test';
import { arrival } from '../src/client/scala40/arrival.ts';
import { draw, take } from '../src/scala40/draw.ts';
import type { Game } from '../src/scala40/state.ts';
import { tableView } from '../src/scala40/table.ts';
import { card, CLUBS, HEARTS, playingGame, seated, SPADES } from './support.ts';

function drawing(): Game {
  return { ...playingGame([seated([card(2, CLUBS)], false), seated([card(9, HEARTS)], false)], [card(5, SPADES)], [card(7, HEARTS)]), phase: 'draw' };
}

test('a drawn card arrives from the stock or the pile, and only its player knows which one it is', () => {
  const start = drawing();
  const drawn = structuredClone(start);
  draw(drawn, 0);
  assert.deepEqual(arrival(tableView(start, 0), tableView(drawn, 0)), { seat: 0, from: 'stock', card: card(5, SPADES) });
  assert.deepEqual(arrival(tableView(start, 1), tableView(drawn, 1)), { seat: 0, from: 'stock', card: null });
  const taken = structuredClone(start);
  take(taken, 0);
  assert.deepEqual(arrival(tableView(start, null), tableView(taken, null)), { seat: 0, from: 'pile', card: null });
});

test('nothing arrives on the first view, on a repaint or when a card goes back', () => {
  const start = tableView(drawing(), 0);
  assert.equal(arrival(null, start), null);
  assert.equal(arrival(start, start), null);
  assert.equal(arrival({ ...start, phase: 'play' }, start), null);
});
