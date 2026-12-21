import assert from 'node:assert/strict';
import test from 'node:test';
import { cues } from '../src/client/cues.ts';
import { draw } from '../src/game/draw.ts';
import { discard } from '../src/game/discard.ts';
import type { Game } from '../src/game/state.ts';
import type { Suit } from '../src/game/cards.ts';
import { tableView } from '../src/game/view.ts';
import type { View } from '../src/views.ts';
import { card, CLUBS, HEARTS, playingGame, seated, SPADES } from './support.ts';

function seen(game: Game, you: number): View {
  return { you, size: 2, seats: [], table: tableView(game, you) };
}

function start(): Game {
  const hand = (suit: Suit): number[] => [2, 5, 9, 12].map(rank => card(rank, suit));
  return { ...playingGame([seated(hand(CLUBS), false), seated(hand(HEARTS), false)], [card(5, SPADES), card(6, SPADES)], [card(7, HEARTS)]), phase: 'draw' };
}

test('drawing, discarding and a new turn each have their sound', () => {
  const before = start();
  const drawn = structuredClone(before);
  draw(drawn, 0);
  assert.deepEqual(cues(seen(before, 1), seen(drawn, 1)), ['draw']);
  const passed = structuredClone(drawn);
  discard(passed, 0, card(2, CLUBS));
  assert.deepEqual(cues(seen(drawn, 1), seen(passed, 1)), ['discard', 'turn']);
  assert.deepEqual(cues(seen(drawn, 0), seen(passed, 0)), ['discard']);
  assert.deepEqual(cues({ you: 0, size: 2, seats: [], table: null }, seen(before, 0)), ['turn']);
  assert.deepEqual(cues({ you: 1, size: 2, seats: [], table: null }, seen(before, 1)), []);
});

test('closing a hand ends it, and the first view or a repaint is silent', () => {
  const before = { ...start(), phase: 'play' as const, players: [seated([card(2, CLUBS)], true), seated([card(9, HEARTS)], false)] };
  const closed = structuredClone(before);
  discard(closed, 0, card(2, CLUBS));
  assert.deepEqual(cues(seen(before, 1), seen(closed, 1)), ['discard', 'end']);
  assert.deepEqual(cues(null, seen(before, 1)), []);
  assert.deepEqual(cues(seen(before, 1), seen(before, 1)), []);
});
