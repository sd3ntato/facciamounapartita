import assert from 'node:assert/strict';
import test from 'node:test';
import { newGame, nextHand } from '../src/bestia/deal.ts';
import { decide } from '../src/bestia/decide.ts';
import type { Play } from '../src/bestia/moves.ts';
import { perform, proceed } from '../src/bestia/play.ts';
import { BESTIA } from '../src/bestia/rules.ts';
import { CHIPS } from '../src/bestia/stakes.ts';
import type { Game } from '../src/bestia/state.ts';
import { tableView } from '../src/bestia/table.ts';
import { entry } from '../src/game/errors.ts';
import { cardAt } from '../src/game/neapolitan.ts';
import { shuffledAs } from '../src/game/random.ts';

const [DENARI, COPPE, SPADE, BASTONI] = [0, 1, 2, 3] as const;

function start(quick: boolean): Game {
  return newGame(4, quick, cards => shuffledAs(cards, 'bestia'));
}

function told(game: Game, ...plays: readonly Play['type'][]): Game {
  for (const type of plays) {
    if (type === 'throw') throw new Error('a card is not told');
    perform(game, game.turn, { type });
  }
  return game;
}

function lay(game: Game, ...cards: readonly number[]): Game {
  for (const card of cards) perform(game, game.turn, { type: 'throw', card });
  return game.phase === 'taken' ? proceed(game) : game;
}

function chipsOf({ players }: Game): number[] {
  return players.map(({ chips }) => chips);
}

function dealtTo(hands: readonly (readonly number[])[], pot: number): Game {
  const game = Object.assign(start(false), { trump: cardAt(5, SPADE), pot });
  game.players.forEach((player, seat) => { player.hand = [...entry(hands, seat, 'hand')]; });
  return game;
}

test('everybody puts three chips, and the player after the dealer speaks first', () => {
  const game = start(false);
  assert.deepEqual([game.pot, chipsOf(game), game.turn, game.phase], [12, [97, 97, 97, 97], 0, 'speak']);
});

test('the only player takes the whole pot', () => {
  const game = told(start(false), 'pass', 'enter', 'pass', 'pass', 'pass', 'pass', 'pass');
  assert.deepEqual([game.phase, game.pot, chipsOf(game)], ['settled', 0, [97, 109, 97, 97]]);
});

test('with no player the pot stays for the next hand, dealt by the next dealer', () => {
  const game = proceed(told(start(false), ...Array.from({ length: 8 }, () => 'pass' as const)));
  assert.deepEqual([game.pot, game.deal, game.dealer, game.turn, chipsOf(game)], [24, 2, 0, 1, [94, 94, 94, 94]]);
});

test('whoever passed may take three new cards, and then plays', () => {
  const game = told(start(false), 'pass', 'enter', 'pass', 'pass');
  const old = [...entry(game.players, 2, 'player').hand];
  assert.deepEqual([game.phase, game.turn], ['offer', 0]);
  assert.throws(() => perform(game, 0, { type: 'enter' }), /prima si cambiano le carte/);
  told(game, 'pass', 'change', 'pass');
  const { hand, changed, standing } = entry(game.players, 2, 'player');
  assert.deepEqual([hand.length, hand.some(card => old.includes(card)), changed, standing], [3, false, true, 'in']);
  assert.deepEqual([game.phase, game.turn], ['play', 1]);
  assert.deepEqual([tableView(game, 0).hand, tableView(game, 0).players.map(({ cards }) => cards)], [[], [0, 3, 3, 0]]);
});

test('a suit must be followed, else a trump played, without having to beat', () => {
  const game = told(dealtTo([
    [cardAt(1, DENARI), cardAt(2, COPPE), cardAt(4, COPPE)],
    [cardAt(2, DENARI), cardAt(3, DENARI), cardAt(3, SPADE)],
    [cardAt(2, SPADE), cardAt(1, SPADE), cardAt(1, BASTONI)],
    [cardAt(2, BASTONI), cardAt(4, BASTONI), cardAt(5, BASTONI)],
  ], 12), 'enter', 'enter', 'enter', 'enter');
  perform(game, 0, { type: 'throw', card: cardAt(1, DENARI) });
  assert.throws(() => perform(game, 1, { type: 'throw', card: cardAt(3, SPADE) }), /devi rispondere a denari/);
  perform(game, 1, { type: 'throw', card: cardAt(2, DENARI) });
  assert.throws(() => perform(game, 2, { type: 'throw', card: cardAt(1, BASTONI) }), /devi giocare una briscola/);
  perform(game, 2, { type: 'throw', card: cardAt(2, SPADE) });
  perform(game, 3, { type: 'throw', card: cardAt(5, BASTONI) });
  assert.deepEqual([proceed(game).turn, game.players.map(({ tricks }) => tricks)], [2, [0, 0, 1, 0]]);
});

test('each trick is worth a third of the pot, and no trick costs the pot, at most 30', () => {
  const hands = [[cardAt(1, SPADE), cardAt(3, SPADE), cardAt(10, SPADE)], [cardAt(2, DENARI), cardAt(4, DENARI), cardAt(6, DENARI)], [], []];
  const outcomes = [12, 48].map(pot => {
    const game = told(dealtTo(hands, pot), 'enter', 'enter', 'pass', 'pass', 'pass', 'pass');
    lay(game, cardAt(1, SPADE), cardAt(2, DENARI));
    lay(game, cardAt(3, SPADE), cardAt(4, DENARI));
    lay(game, cardAt(10, SPADE), cardAt(6, DENARI));
    return [game.pot, game.result?.changes, game.result?.fallen];
  });
  assert.deepEqual(outcomes, [[12, [12, -12, 0, 0], [1]], [30, [48, -30, 0, 0], [1]]]);
});

test('no chip is ever lost, a round is four hands and a match three rounds', () => {
  let game = start(false);
  let deals = 0;
  while (game.phase !== 'over') {
    if (game.phase === 'scored') game = nextHand(game, cards => shuffledAs(cards, String(deals)));
    else if (BESTIA.rest(game) === null) game = perform(game, game.turn, decide(tableView(game, game.turn)));
    else {
      if (game.phase === 'settled') deals += 1;
      game = proceed(game);
    }
    assert.equal(game.pot + chipsOf(game).reduce((sum, chips) => sum + chips, 0), 4 * CHIPS);
    assert.ok(Math.min(...chipsOf(game)) >= 0);
  }
  assert.deepEqual([deals, game.round], [12, 3]);
  assert.deepEqual(BESTIA.winners(game), chipsOf(game).flatMap((chips, seat) => (chips === Math.max(...chipsOf(game)) ? [seat] : [])));
});
