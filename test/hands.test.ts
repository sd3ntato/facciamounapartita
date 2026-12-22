import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sameHand } from '../src/client/scala40/hands.ts';
import { tableView } from '../src/scala40/table.ts';
import { card, playingGame, seated, SPADES } from './support.ts';

const START = tableView(playingGame([seated([card(2, SPADES)], false), seated([card(3, SPADES)], false)], [], []), 0);
const SCORED = START.players.map((held, seat) => ({ ...held, score: seat * 20 }));
const END = { ...START, players: SCORED, outcome: { closer: 0, penalties: [0, 20] } };

test('a hand lasts until the next one starts, scores included', () => {
  assert.equal(sameHand(START, START), true);
  assert.equal(sameHand(START, END), true);
  assert.equal(sameHand(END, { ...END, outcome: null }), false);
});

test('a new hand is noticed even by who missed the end of the last one', () => {
  assert.equal(sameHand(START, { ...START, players: SCORED }), false);
});
