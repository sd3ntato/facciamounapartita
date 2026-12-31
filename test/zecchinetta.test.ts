import assert from 'node:assert/strict';
import test from 'node:test';
import { entry } from '../src/game/errors.ts';
import { card, cardAt } from '../src/game/neapolitan.ts';
import { shufflesOf } from '../src/game/random.ts';
import { dealsIn, newGame } from '../src/zecchinetta/deal.ts';
import { mostFor, perform, proceed } from '../src/zecchinetta/play.ts';
import { ZECCHINETTA } from '../src/zecchinetta/rules.ts';
import type { Game } from '../src/zecchinetta/state.ts';

const FIVE = cardAt(5, 0);
const TWO = cardAt(2, 0);

function start(...next: readonly number[]): Game {
  const game = newGame(3, false, shufflesOf('zecchinetta'));
  game.lanes = [FIVE, TWO].map(id => ({ card: id, fate: 'open', bets: [0, 0, 0] }));
  game.stock = [...next].reverse();
  perform(game, 0, { type: 'stake', card: FIVE, chips: 10 });
  perform(game, 1, { type: 'stake', card: TWO, chips: 5 });
  assert.equal(game.phase, 'turning');
  return game;
}

function chipsOf({ players }: Game): number[] {
  return players.map(({ chips }) => chips);
}

void test('a first bank card like one of the two wins that bet, gives back the other and passes', () => {
  const game = proceed(start(cardAt(5, 1)));
  assert.deepEqual([game.phase, chipsOf(game), game.result?.passes], ['settled', [90, 100, 110], true]);
  assert.equal(proceed(game).dealer, 0);
});

void test('a match wins for the bank, the bank card pays the bets left at even money', () => {
  const game = start(cardAt(7, 0), cardAt(5, 2), cardAt(5, 3), cardAt(7, 1));
  proceed(game);
  assert.equal(proceed(game).lanes[0]?.fate, 'lost');
  assert.deepEqual([proceed(game).event, game.phase], ['dead', 'turning']);
  proceed(game);
  assert.deepEqual([chipsOf(game), game.result?.changes, game.result?.passes], [[90, 105, 105], [-10, 5, 5], true]);
});

void test('a new rank opens to bets, and losing them all ends the hand with the bank staying', () => {
  const game = start(cardAt(7, 0), cardAt(9, 0), cardAt(9, 1), cardAt(5, 1), cardAt(2, 1));
  proceed(game);
  proceed(game);
  assert.deepEqual([game.event, game.phase, game.turn], ['opened', 'stake', 0]);
  perform(game, 0, { type: 'stake', card: cardAt(9, 0), chips: 1 });
  perform(game, 1, { type: 'pass' });
  while (game.phase === 'turning') proceed(game);
  assert.deepEqual([chipsOf(game), game.result?.passes], [[89, 95, 116], false]);
  assert.equal(proceed(game).dealer, 2);
});

void test('nobody bets more than the bank can pay, and the bank does not bet', () => {
  const game = newGame(3, false, shufflesOf('tetto'));
  entry(game.players, 2, 'player').chips = 12;
  const lane = entry(game.lanes, 0, 'lane').card;
  assert.throws(() => perform(game, 2, { type: 'pass' }), /non è il tuo turno/);
  perform(game, 0, { type: 'stake', card: lane, chips: 10 });
  assert.equal(mostFor(game, 1), 2);
  assert.throws(() => perform(game, 1, { type: 'stake', card: lane, chips: 5 }), /il banco non potrebbe pagare/);
});

void test('games between bots end in time, with every chip accounted for and no equal cards to bet on', () => {
  for (const seats of [2, 3, 4]) for (let round = 0; round < 60; round += 1) {
    let game = ZECCHINETTA.begin(seats, round % 2 === 0, shufflesOf(`${String(seats)} ${String(round)}`));
    for (let step = 0; game.phase !== 'over'; step += 1) {
      assert.ok(step < 5000, 'the game never ends');
      const turn = ZECCHINETTA.turn(game);
      game = turn === null ? ZECCHINETTA.proceed(game) : ZECCHINETTA.play(game, turn, ZECCHINETTA.decide(ZECCHINETTA.table(game, turn), turn, []));
      const lying = game.lanes.filter(({ fate }) => fate === 'open').flatMap(({ bets }) => bets).reduce((sum, chips) => sum + chips, 0);
      assert.equal(chipsOf(game).reduce((sum, chips) => sum + chips, 0) + (game.phase === 'settled' || game.phase === 'over' ? 0 : lying), 100 * seats);
      assert.ok(chipsOf(game).every(chips => chips >= 0));
      assert.equal(new Set(game.lanes.map(lane => card(lane.card).rank)).size, game.lanes.length);
    }
    assert.ok(game.deal <= dealsIn(game));
  }
});

void test('the new deal starts from the first who still has chips', () => {
  const game = start(cardAt(5, 1));
  proceed(game);
  const { dealer } = proceed(structuredClone(game));
  const broke = (dealer + 1) % 3;
  entry(game.players, broke, 'player').chips = 0;
  assert.equal(proceed(game).turn, (dealer + 2) % 3);
});
