import assert from 'node:assert/strict';
import test from 'node:test';
import { idOf, type Suit } from '../src/game/french.ts';
import { entry } from '../src/game/errors.ts';
import { shufflesOf } from '../src/game/random.ts';
import { deckFor, newGame } from '../src/telesina/deal.ts';
import { perform, proceed } from '../src/telesina/play.ts';
import { TELESINA } from '../src/telesina/rules.ts';
import { tableView } from '../src/telesina/table.ts';
import { beats, lowestFor, worthOf } from '../src/telesina/worth.ts';

const LETTERS: Readonly<Record<string, Suit>> = { P: 0, C: 1, Q: 2, F: 3 };
const RANKS: Readonly<Record<string, number>> = { A: 1, J: 11, D: 12, K: 13 };

function cards(text: string): number[] {
  return text.split(' ').map(name => {
    const suit = LETTERS[name.slice(-1)];
    assert.ok(suit !== undefined);
    const rank = name.slice(0, -1);
    return idOf({ rank: RANKS[rank] ?? Number(rank), suit });
  });
}

function shapes(...hands: readonly string[]): string[] {
  return hands.map(hand => worthOf(cards(hand), lowestFor(4)).shape);
}

function wins(one: string, other: string): boolean {
  const [mine, theirs] = [one, other].map(hand => worthOf(cards(hand), lowestFor(4)));
  assert.ok(mine !== undefined && theirs !== undefined);
  assert.equal(beats(theirs, mine), !beats(mine, theirs));
  return beats(mine, theirs);
}

void test('the deck starts at eleven less the players, and keeps the aces', () => {
  assert.deepEqual([4, 3, 2].map(seats => deckFor(seats).length), [32, 28, 24]);
});

void test('every hand is told apart, with the ace under the lowest card too', () => {
  assert.deepEqual(shapes('KP KC 9P 8C 7Q', 'KP KC 9P 9C 7Q', 'KP KC KQ 9C 7Q', 'AP 7C 8Q 9C 10Q', 'KP KC KQ 9C 9Q', 'AP 7P 8P KP 10P', 'KP KC KQ KF 9Q', 'AP 7P 8P 9P 10P', 'AP 7C 8Q 9C JQ'), ['pair', 'pairs', 'three', 'straight', 'full', 'flush', 'four', 'royal', 'high']);
});

void test('a flush beats a full house, ties go by rank and then by suit', () => {
  assert.ok(wins('AP 7P 8P KP 10P', 'KP KC KQ 9C 9Q'));
  assert.ok(wins('8P 9C 10Q JF DC', 'AP 7C 8Q 9C 10Q'));
  assert.ok(wins('KC KF 9P 8C 7Q', 'KP KQ 9F 8Q 7F'));
  assert.ok(wins('AP AF 9P 8C 7Q', 'KC KQ DF JQ 10F'));
});

void test('the lowest straight flush beats the highest, which beats the middle ones, which beat the lowest', () => {
  const [low, middle, high] = ['AP 7P 8P 9P 10P', '8C 9C 10C JC DC', 'AQ KQ DQ JQ 10Q'] as const;
  assert.ok(wins(low, high) && wins(high, middle) && wins(middle, low));
});

void test('who shows the best card speaks, may wait without betting, and must answer a bet', () => {
  const game = newGame(3, true, shufflesOf('telesina'));
  const first = game.turn;
  const [second, third] = [(first + 1) % 3, (first + 2) % 3];
  assert.throws(() => perform(game, first, { type: 'pass' }), /puoi restare senza puntare/);
  assert.throws(() => perform(game, first, { type: 'stay' }), /non ha ancora puntato nessuno/);
  perform(game, first, { type: 'check' });
  perform(game, second, { type: 'raise', by: 5 });
  assert.throws(() => perform(game, third, { type: 'check' }), /qualcuno ha già puntato/);
  perform(game, third, { type: 'pass' });
  assert.equal(game.turn, first);
  perform(game, first, { type: 'stay' });
  assert.deepEqual([game.phase, game.pot], ['gather', 16]);
  proceed(game);
  assert.deepEqual(game.players.map(({ hand }) => hand.length), [first, second, third].map(seat => (seat === third ? 2 : 3)).map((_, seat) => (seat === third ? 2 : 3)));
});

void test('the covered card stays hidden until the hands are compared', () => {
  const game = newGame(2, true, shufflesOf('coperta'));
  const secret = entry(entry(game.players, 1, 'player').hand, 0, 'card');
  assert.ok(!JSON.stringify([tableView(game, 0).players, tableView(game, null)]).includes(`"open":[${String(secret)}`));
  while (game.phase !== 'shown') {
    if (game.phase === 'bet') perform(game, game.turn, { type: 'check' });
    else proceed(game);
  }
  assert.deepEqual([game.award?.compared, tableView(game, 0).players[1]?.open[0], tableView(game, 0).players[1]?.covered], [true, secret, 0]);
});

void test('games between bots end within eight hands with every chip accounted for', () => {
  for (const seats of [2, 3, 4]) for (let round = 0; round < 6; round += 1) {
    let game = TELESINA.begin(seats, false, shufflesOf(`${String(seats)} ${String(round)}`));
    for (let step = 0; game.phase !== 'over'; step += 1) {
      assert.ok(step < 2000, 'the game never ends');
      const turn = TELESINA.turn(game);
      if (game.phase === 'scored') game = TELESINA.next(game, shufflesOf(String(step)));
      else game = turn === null ? TELESINA.proceed(game) : TELESINA.play(game, turn, TELESINA.decide(TELESINA.table(game, turn), turn, []));
      assert.equal(game.pot + game.players.reduce((sum, { chips, bet }) => sum + chips + bet, 0), 100 * seats);
    }
    assert.ok(game.round <= 8);
  }
});
