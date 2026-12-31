import assert from 'node:assert/strict';
import test from 'node:test';
import { bound, PACK, pointsIn, suitOf } from '../src/belote/cards.ts';
import { newGame } from '../src/belote/deal.ts';
import { meldRank, meldsIn } from '../src/belote/melds.ts';
import { perform, proceed } from '../src/belote/play.ts';
import { BELOTE_RULES } from '../src/belote/rules.ts';
import type { Game } from '../src/belote/state.ts';
import { tableView } from '../src/belote/table.ts';
import { entry } from '../src/game/errors.ts';
import { idOf, type Suit, SUITS } from '../src/game/french.ts';
import { shufflesOf } from '../src/game/random.ts';

const [SPADES, HEARTS, DIAMONDS, CLUBS] = SUITS as readonly [Suit, Suit, Suit, Suit];

function start(): Game {
  return newGame(4, false, shufflesOf('belote'));
}

function cards(suit: Suit, ...ranks: readonly number[]): number[] {
  return ranks.map(rank => idOf({ rank, suit }));
}

function lastTrick(won: readonly (readonly number[])[], trick: readonly number[], bidder: number): Game {
  const game = start();
  Object.assign(game, { phase: 'taken', trump: HEARTS, bidder, trick: trick.map((card, seat) => ({ seat, card })) });
  game.players.forEach((player, seat) => Object.assign(player, { hand: [], won: [...entry(won, seat, 'pile')] }));
  return proceed(game);
}

void test('the turned suit is offered first, then the others, and all passing twice deals again', () => {
  const game = start();
  const own = suitOf(game.turned);
  const other = SUITS.find(suit => suit !== own);
  assert.ok(other !== undefined);
  assert.throws(() => perform(game, 0, { type: 'accept', suit: other }), /non puoi scegliere/);
  for (const seat of [0, 1, 2, 3]) perform(game, seat, { type: 'pass' });
  assert.throws(() => perform(game, 0, { type: 'accept', suit: own }), /non puoi scegliere/);
  for (const seat of [0, 1, 2, 3]) perform(game, seat, { type: 'pass' });
  assert.equal(game.phase, 'passed');
  const again = proceed(game);
  assert.deepEqual([again.phase, again.passes, again.dealer], ['accept', 0, 0]);
});

void test('who accepts takes the turned card and everybody has eight', () => {
  const game = start();
  const own = suitOf(game.turned);
  perform(game, 0, { type: 'pass' });
  perform(game, 1, { type: 'accept', suit: own });
  assert.deepEqual([game.players.map(({ hand }) => hand.length), game.stock.length, game.turn], [[8, 8, 8, 8], 0, 0]);
  assert.ok(entry(game.players, 1, 'player').hand.includes(game.turned));
});

void test('suit is followed, then trumps are owed unless the partner holds the trick, and they must go higher', () => {
  const hand = [...cards(HEARTS, 7, 11), ...cards(CLUBS, 8)];
  const owing = (trick: readonly number[], own = hand): readonly number[] => bound({ hand: own, trick: trick.map((card, seat) => ({ seat, card })), trump: HEARTS, seat: trick.length, seats: 4 }).cards;
  assert.deepEqual(owing(cards(CLUBS, 1)), cards(CLUBS, 8));
  assert.deepEqual(owing(cards(SPADES, 1)), cards(HEARTS, 7, 11));
  assert.deepEqual(owing([...cards(SPADES, 1), ...cards(SPADES, 7)]), hand);
  assert.deepEqual(owing([...cards(SPADES, 1), ...cards(HEARTS, 9)]), hand.filter(id => id !== entry(hand, 2, 'card') && id !== entry(hand, 0, 'card')));
  assert.deepEqual(owing([...cards(SPADES, 1), ...cards(HEARTS, 11)], [...cards(HEARTS, 7), ...cards(CLUBS, 8)]), cards(HEARTS, 7));
  assert.deepEqual(owing(cards(HEARTS, 9)), cards(HEARTS, 11));
});

void test('runs and fours are found, and fours beat runs', () => {
  const run = meldsIn([...cards(SPADES, 10, 11, 12), ...cards(CLUBS, 13, 1, 7, 8)]);
  assert.deepEqual(run.map(({ kind, points }) => [kind, points]), [['run', 20]]);
  const four = meldsIn(SUITS.flatMap(suit => cards(suit, 12)));
  const long = meldsIn(cards(DIAMONDS, 9, 10, 11, 12, 13, 1));
  assert.deepEqual([four[0]?.points, long[0]?.points], [100, 100]);
  assert.ok(meldRank(entry(four, 0, 'meld'), HEARTS) > meldRank(entry(long, 0, 'meld'), HEARTS));
  assert.equal(pointsIn(PACK, HEARTS), 152);
});

void test('a side that took the trumps and falls short gives everything away', () => {
  const rest = PACK.filter(id => !cards(CLUBS, 7, 8, 9, 10).includes(id));
  const short = lastTrick([cards(SPADES, 7), rest.filter(id => id !== idOf({ rank: 7, suit: SPADES })), [], []], cards(CLUBS, 7, 8, 9, 10), 0);
  assert.deepEqual([short.outcome?.made, short.outcome?.sides.map(({ gain }) => gain)], [false, [0, 162, 0, 162]]);
  const swept = lastTrick([[], rest, [], []], cards(CLUBS, 7, 8, 9, 10), 1);
  assert.deepEqual([swept.outcome?.made, swept.outcome?.swept, swept.outcome?.sides.map(({ gain }) => gain)], [true, true, [0, 252, 0, 252]]);
});

void test('hands between bots keep every card and share out 162 points, or 252 for a sweep', () => {
  for (let round = 0; round < 25; round += 1) {
    let game = BELOTE_RULES.begin(4, true, shufflesOf(`mano ${String(round)}`));
    for (let step = 0; game.phase !== 'over'; step += 1) {
      assert.ok(step < 2000, 'the hand never ends');
      const turn = BELOTE_RULES.turn(game);
      game = turn === null ? BELOTE_RULES.proceed(game) : BELOTE_RULES.play(game, turn, BELOTE_RULES.decide(tableView(game, turn), turn, []));
      const all = [...game.players.flatMap(({ hand, won }) => [...hand, ...won]), ...game.stock, ...game.trick.map(({ card }) => card), ...game.trump === null ? [game.turned] : []];
      assert.equal(new Set(all).size, PACK.length);
    }
    const { outcome } = game;
    assert.ok(outcome !== null);
    assert.equal(entry(outcome.sides, 0, 'side').cards + entry(outcome.sides, 1, 'side').cards, outcome.swept ? 252 : 162);
  }
});
