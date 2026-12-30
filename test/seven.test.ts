import assert from 'node:assert/strict';
import test from 'node:test';
import { CHIPS } from '../src/game/betting.ts';
import { entry } from '../src/game/errors.ts';
import { cardAt } from '../src/game/neapolitan.ts';
import { shuffledAs } from '../src/game/random.ts';
import { newGame, nextHand } from '../src/seven/deal.ts';
import { decide } from '../src/seven/decide.ts';
import type { Play } from '../src/seven/moves.ts';
import { perform, proceed } from '../src/seven/play.ts';
import { beatsBank, isBust, isRoyal, pointsOf, WILD } from '../src/seven/points.ts';
import { SETTE_E_MEZZO } from '../src/seven/rules.ts';
import { mostFor } from '../src/seven/stakes.ts';
import type { Game } from '../src/seven/state.ts';
import { tableView } from '../src/seven/table.ts';

const [DENARI, COPPE, SPADE, BASTONI] = [0, 1, 2, 3] as const;
const MORE: Play = { type: 'more' };
const STAY: Play = { type: 'stay' };
const FIVE: Play = { type: 'stake', chips: 5 };

function start(seats: number, quick: boolean, seed: string): Game {
  return newGame(seats, quick, cards => shuffledAs(cards, seed));
}

function dealtTo(hands: readonly number[], next: readonly number[]): Game {
  const game = start(hands.length, true, 'sette');
  game.dealer = hands.length - 1;
  game.turn = 0;
  game.players.forEach((player, seat) => { player.hand = [entry(hands, seat, 'card')]; });
  game.stock.push(...[...next].reverse());
  return game;
}

function played(game: Game, ...plays: readonly Play[]): Game {
  for (const play of plays) perform(game, game.turn, play);
  return game;
}

function chipsOf({ players }: Game): number[] {
  return players.map(({ chips }) => chips);
}

test('figures are worth a half, and the king of coins whatever helps the most', () => {
  assert.deepEqual([
    [cardAt(8, COPPE)], [cardAt(1, COPPE), cardAt(10, SPADE)], [cardAt(7, SPADE), cardAt(9, SPADE)],
    [WILD], [WILD, cardAt(3, COPPE)], [WILD, cardAt(10, COPPE)], [WILD, cardAt(7, COPPE)], [WILD, cardAt(7, COPPE), cardAt(8, COPPE)],
  ].map(pointsOf), ['½', '1½', '7½', '½', '7', '7½', '7½', '8']);
});

test('ties go to the bank, unless only the player has it with two cards', () => {
  const royal = [cardAt(7, SPADE), cardAt(9, SPADE)];
  const long = [cardAt(4, SPADE), cardAt(3, SPADE), cardAt(8, SPADE)];
  assert.deepEqual([beatsBank(royal, long), beatsBank(long, royal), beatsBank(long, long), beatsBank(royal, royal)], [true, false, false, false]);
  assert.deepEqual([isRoyal(royal), isRoyal(long), isBust([cardAt(7, SPADE), cardAt(1, SPADE)])], [true, false, true]);
  assert.ok(beatsBank([cardAt(2, COPPE)], [cardAt(7, COPPE), cardAt(4, COPPE)]));
});

test('the covered card is not seen before staking, not even by its owner', () => {
  const game = dealtTo([cardAt(4, COPPE), cardAt(5, COPPE)], []);
  assert.deepEqual([tableView(game, 0).hand, tableView(game, 0).players.map(({ covered }) => covered)], [[], [1, 1]]);
  assert.throws(() => perform(game, 0, MORE), /prima si punta/);
  perform(game, 0, FIVE);
  assert.equal(tableView(game, 0).hand?.length, 1);
  assert.deepEqual([tableView(game, 1).players[0]?.open, tableView(game, null).hand], [[], null]);
  assert.throws(() => perform(game, 0, FIVE), /hai già puntato/);
});

test('whoever goes over pays at once, and with nobody left the bank does not play', () => {
  const game = dealtTo([cardAt(7, COPPE), cardAt(4, COPPE)], [cardAt(1, COPPE)]);
  played(game, FIVE, MORE);
  assert.deepEqual([game.phase, game.players[0]?.standing, chipsOf(game), game.result?.changes], ['settled', 'bust', [95, 105], [-5, 5]]);
  assert.equal(proceed(game).dealer, 1);
});

test('seven and a half with two cards pays double and takes the bank', () => {
  const game = dealtTo([cardAt(7, COPPE), cardAt(6, COPPE)], [cardAt(8, COPPE)]);
  played(game, FIVE, MORE);
  assert.deepEqual([game.phase, game.turn, tableView(game, 1).players[0]?.open.length], ['bank', 1, 2]);
  played(game, STAY);
  assert.deepEqual([chipsOf(game), game.result?.heir], [[110, 90], 0]);
  assert.equal(proceed(game).dealer, 0);
});

test('the bank going over pays whoever is still in, and keeps the stakes of who is not', () => {
  const game = dealtTo([cardAt(5, COPPE), cardAt(7, COPPE), cardAt(3, COPPE), cardAt(6, COPPE)], [cardAt(4, COPPE), cardAt(2, SPADE)]);
  played(game, FIVE, STAY, FIVE, MORE, { type: 'stake', chips: 10 }, STAY, MORE);
  assert.deepEqual([game.result?.changes, chipsOf(game)], [[5, -5, 10, -10], [105, 95, 110, 90]]);
});

test('nobody stakes more than the bank could pay double', () => {
  const game = dealtTo([cardAt(4, COPPE), cardAt(5, COPPE), cardAt(6, COPPE), cardAt(3, COPPE)], []);
  entry(game.players, 3, 'player').chips = 16;
  assert.equal(mostFor(game.players, 3, 0), 6);
  assert.throws(() => perform(game, 0, { type: 'stake', chips: 10 }), /troppo/);
  played(game, FIVE, STAY);
  assert.equal(mostFor(game.players, 3, 1), game.players[0]?.standing === 'in' ? 2 : 6);
});

test('a match that ends even is won by nobody', () => {
  const game = dealtTo([cardAt(4, COPPE), cardAt(5, COPPE)], []);
  Object.assign(game, { phase: 'settled', stock: [] });
  assert.deepEqual(SETTE_E_MEZZO.winners(proceed(game)), []);
});

test('when whoever is not a bot runs out of chips the match ends with that hand', () => {
  const game = dealtTo([cardAt(7, COPPE), cardAt(5, COPPE), cardAt(4, COPPE), cardAt(6, SPADE)], [cardAt(2, COPPE)]);
  entry(game.players, 0, 'player').chips = 5;
  played(game, FIVE, MORE, FIVE, STAY, FIVE, STAY, STAY);
  assert.deepEqual([game.phase, SETTE_E_MEZZO.active(game, 0), SETTE_E_MEZZO.active(game, 1)], ['settled', false, true]);
  const ended = proceed(SETTE_E_MEZZO.unattended({ ...game, quick: false }));
  assert.deepEqual([ended.phase, SETTE_E_MEZZO.winners(ended)], ['over', [3]]);
});

test('the order of a deck shuffled again cannot be told from what is on the table', () => {
  assert.equal('seed' in tableView(start(4, false, 'segreto'), 0), false);
});

test('bots end every match, no chip is lost and each deck gives the bank to another player', () => {
  for (const [seats, seed] of [[2, 'due'], [4, 'quattro'], [4, 'altri'], [2, 'ancora']] as const) {
    let game = start(seats, false, seed);
    let plays = 0;
    while (game.phase !== 'over') {
      if (game.phase === 'scored') game = nextHand(game, cards => shuffledAs(cards, `${seed} ${String(game.round)}`));
      else if (SETTE_E_MEZZO.rest(game) === null) game = perform(game, game.turn, decide(tableView(game, game.turn), game.turn));
      else game = proceed(game);
      const staked = game.phase === 'settled' || game.phase === 'scored' || game.phase === 'over' ? 0 : game.players.reduce((sum, { stake, standing }) => sum + (standing === 'bust' ? 0 : stake), 0);
      assert.equal(staked + chipsOf(game).reduce((sum, chips) => sum + chips, 0), seats * CHIPS);
      assert.ok(Math.min(...chipsOf(game)) >= 0);
      plays += 1;
      assert.ok(plays < 2000, 'the match never ends');
    }
    assert.ok(game.round <= seats);
    const best = chipsOf(game).flatMap((chips, seat) => (chips === Math.max(...chipsOf(game)) ? [seat] : []));
    assert.deepEqual(SETTE_E_MEZZO.winners(game), best.length === 1 ? best : []);
  }
});

test('the bank stops when it already wins and asks when it loses for sure', () => {
  const win = played(dealtTo([cardAt(4, COPPE), cardAt(5, BASTONI)], []), FIVE, STAY);
  entry(win.players, 1, 'player').hand = [cardAt(7, BASTONI)];
  assert.deepEqual(decide(tableView(win, 1), 1), STAY);
  const lost = played(dealtTo([cardAt(4, COPPE), cardAt(3, DENARI)], [cardAt(3, COPPE), cardAt(8, COPPE)]), FIVE, MORE, MORE);
  assert.deepEqual([lost.phase, decide(tableView(lost, 1), 1)], ['bank', MORE]);
});
