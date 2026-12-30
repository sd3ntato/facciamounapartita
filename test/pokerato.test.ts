import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Suit } from '../src/game/french.ts';
import { shuffledAs } from '../src/game/random.ts';
import { newGame, nextHand } from '../src/pokerato/deal.ts';
import { decide } from '../src/pokerato/decide.ts';
import { perform } from '../src/pokerato/play.ts';
import { RAMINO_POKERATO } from '../src/pokerato/rules.ts';
import { ENTRY } from '../src/pokerato/stakes.ts';
import type { Game } from '../src/pokerato/state.ts';
import { tableView } from '../src/pokerato/table.ts';
import { CHIPS } from '../src/game/betting.ts';
import { card, CLUBS, grouped, HEARTS, JOKER, SPADES } from './support.ts';

const LAST = card(2, CLUBS);

function start(seats: number, quick: boolean, seed: string): Game {
  return newGame(seats, quick, cards => shuffledAs(cards, seed));
}

function row(from: number, to: number, suit: Suit): number[] {
  return Array.from({ length: to - from + 1 }, (_, index) => card(from + index, suit));
}

function chipsOf({ players }: Game): number[] {
  return players.map(({ chips }) => chips);
}

function closing(groups: readonly number[][]): Game {
  const game = perform(perform(start(2, true, 'chiude'), 0, { type: 'raise', by: 10 }), 1, { type: 'stay' });
  const [player] = game.laid.players;
  assert.ok(player !== undefined);
  player.hand = groups.flat();
  game.laid.stock.push(LAST);
  const drawn = perform(game, 0, { type: 'draw' });
  return perform(perform(drawn, 0, { type: 'stage', groups: grouped(groups), live: false }), 0, { type: 'discard', card: LAST });
}

test('everybody pays the entry, bets come before playing, and nobody sees the hands of the others', () => {
  const game = start(4, true, 'inizio');
  assert.deepEqual([chipsOf(game), game.phase, game.turn, game.laid.players.map(({ hand }) => hand.length)], [[95, 95, 95, 95], 'bet', 0, [10, 10, 10, 10]]);
  assert.throws(() => perform(game, 0, { type: 'draw' }), /prima si punta/);
  assert.throws(() => perform(game, 0, { type: 'stay' }), /non ha ancora puntato/);
  assert.throws(() => perform(game, 1, { type: 'pass' }), /non è il tuo turno/);
  assert.equal(tableView(game, null).hand, null);
});

test('who leaves is skipped, and the first after the dealer who stayed begins', () => {
  const game = start(4, true, 'lascia');
  perform(game, 0, { type: 'pass' });
  perform(game, 1, { type: 'raise', by: 5 });
  perform(game, 2, { type: 'raise', by: 5 });
  perform(game, 3, { type: 'pass' });
  assert.deepEqual([game.phase, game.turn], ['bet', 1]);
  perform(game, 1, { type: 'stay' });
  assert.deepEqual([game.phase, game.turn, chipsOf(game)], ['draw', 1, [95, 85, 85, 95]]);
  assert.throws(() => perform(game, 1, { type: 'raise', by: 1 }), /puntate sono finite/);
  const drawn = perform(game, 1, { type: 'draw' });
  const [thrown] = drawn.laid.players[1]?.hand ?? [];
  assert.ok(thrown !== undefined);
  assert.equal(perform(drawn, 1, { type: 'discard', card: thrown }).turn, 2);
});

test('with somebody left without chips nobody can bet, and the hand is played at once', () => {
  const game = start(4, false, 'corto');
  game.phase = 'scored';
  game.players.forEach((player, seat) => { player.chips = seat === 1 ? ENTRY : CHIPS; });
  const dealt = nextHand(game, cards => shuffledAs(cards, 'dopo'));
  assert.deepEqual([dealt.phase, dealt.turn, chipsOf(dealt)], ['draw', 1, [95, 0, 95, 95]]);
  assert.equal(nextHand(dealt, cards => shuffledAs(cards, 'ancora')), dealt);
  assert.equal(perform(dealt, 1, { type: 'draw' }).phase, 'play');
});

test('the last one left takes the pot without playing', () => {
  const game = start(4, true, 'soli');
  for (const seat of [0, 1, 2]) perform(game, seat, { type: 'pass' });
  assert.deepEqual([game.phase, game.outcome?.closer, game.outcome?.folded, chipsOf(game)], ['over', 3, true, [95, 95, 95, 115]]);
});

test('closing takes the pot, and more with few combinations', () => {
  const three = closing([row(1, 3, SPADES), row(5, 7, HEARTS), row(9, 12, SPADES)]);
  assert.deepEqual([three.outcome?.extra, chipsOf(three)], [0, [115, 85]]);
  const two = closing([row(1, 5, SPADES), row(5, 9, HEARTS)]);
  assert.deepEqual([two.outcome?.extra, chipsOf(two)], [1, [130, 70]]);
  const jolly = closing([[...row(1, 9, SPADES), JOKER]]);
  assert.deepEqual([jolly.outcome?.extra, chipsOf(jolly)], [3, [160, 40]]);
  const clean = closing([row(1, 10, SPADES)]);
  assert.deepEqual([clean.outcome?.extra, chipsOf(clean)], [4, [175, 25]]);
});

test('bots end every match and no chip is lost', () => {
  for (const [seats, seed] of [[2, 'due'], [4, 'quattro'], [4, 'altri']] as const) {
    let game = start(seats, false, seed);
    let plays = 0;
    while (game.phase !== 'over') {
      if (game.phase === 'scored') game = nextHand(game, cards => shuffledAs(cards, `${seed} ${String(game.round)}`));
      else game = perform(game, game.turn, decide(tableView(game, game.turn), game.turn, []));
      const pot = game.outcome === null ? game.players.reduce((sum, { bet }) => sum + ENTRY + bet, 0) : 0;
      assert.equal(pot + chipsOf(game).reduce((sum, chips) => sum + chips, 0), seats * CHIPS);
      plays += 1;
      assert.ok(plays < 5000, 'the match never ends');
    }
    assert.ok(RAMINO_POKERATO.winners(game).length <= 1);
  }
});
