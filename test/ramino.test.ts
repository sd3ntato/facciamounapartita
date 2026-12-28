import assert from 'node:assert/strict';
import test from 'node:test';
import { entry } from '../src/game/errors.ts';
import { makeMeld } from '../src/scala40/combine.ts';
import type { Game } from '../src/scala40/state.ts';
import { advise } from '../src/ramino/advise.ts';
import type { Play } from '../src/ramino/moves.ts';
import { perform } from '../src/ramino/perform.ts';
import { bestPlan } from '../src/ramino/plan.ts';
import { RAMINO } from '../src/ramino/rules.ts';
import { RAMINO_KIND } from '../src/worker/ramino.ts';
import { card, CLUBS, DIAMONDS, HEARTS, JOKER, playingGame, repeated, seated, SPADES } from './support.ts';

const RUN = [card(8, SPADES), card(9, SPADES), card(10, SPADES)];
const FOURS = [card(4, HEARTS), card(4, DIAMONDS), card(4, CLUBS)];
const QUEENS = [card(12, HEARTS), card(12, DIAMONDS), card(12, CLUBS), JOKER];
const LAST = card(2, CLUBS);
const FULL = [...RUN, ...FOURS, ...QUEENS, LAST];

function holding(hand: number[]): Game {
  return playingGame([seated([...hand], false), seated([card(1, SPADES), JOKER + 1, card(13, CLUBS), card(5, CLUBS)], false)], [card(3, DIAMONDS)], [card(6, CLUBS)]);
}

function staging(groups: readonly number[][]): Play {
  return { type: 'stage', groups: groups.map((cards, key) => ({ key, cards, at: { x: 0.5, y: 0.5 } })), live: false };
}

test('ten cards each, one in the pile, and nothing to open', () => {
  const game = RAMINO.begin(4, false, repeated('deal'));
  assert.deepEqual([game.players.map(({ hand }) => hand.length), game.discard.length, game.stock.length], [[10, 10, 10, 10], 1, 67]);
});

test('the melds are laid all together, only to close, and the others count every card', () => {
  const partial = perform(holding(FULL), 0, staging([RUN, FOURS]));
  assert.throws(() => perform(structuredClone(partial), 0, { type: 'discard', card: LAST }), /solo per chiudere/);
  const wrong = perform(holding(FULL), 0, staging([[...RUN, card(4, HEARTS)], [card(4, DIAMONDS), card(4, CLUBS), ...QUEENS]]));
  assert.throws(() => perform(wrong, 0, { type: 'discard', card: LAST }), /non valida/);
  const closed = perform(perform(partial, 0, staging([RUN, FOURS, QUEENS])), 0, { type: 'discard', card: LAST });
  assert.deepEqual([closed.outcome, closed.phase, closed.melds.length, closed.players[0]?.hand], [{ closer: 0, penalties: [0, 51] }, 'scored', 3, []]);
});

test('the card taken from the pile can be kept or put back, not thrown away', () => {
  const game = holding(FULL.slice(0, 10));
  game.phase = 'draw';
  const taken = perform(game, 0, { type: 'take' });
  assert.throws(() => perform(structuredClone(taken), 0, { type: 'discard', card: card(6, CLUBS) }), /appena presa/);
  assert.equal(perform(structuredClone(taken), 0, { type: 'undo' }).phase, 'draw');
  assert.deepEqual(perform(taken, 0, { type: 'discard', card: card(8, SPADES) }).turn, 1);
});

test('what is being arranged on the table is only seen by its player', () => {
  const game = perform(holding(FULL), 0, staging([RUN]));
  assert.deepEqual([0, 1, null].map(seat => RAMINO.table(game, seat).draft.length), [1, 0, 0]);
  assert.equal(RAMINO.table(game, 1).game, 'ramino');
});

test('the bot closes when it can, and the advice says how', () => {
  const plan = bestPlan(FULL, null, []);
  assert.deepEqual([plan.groups.flatMap(({ cards }) => cards).length, plan.worth], [10, Infinity]);
  assert.ok(plan.groups.every(({ cards }) => makeMeld(cards) !== null));
  const table = RAMINO.table(perform(holding(FULL), 0, staging([RUN, FOURS, QUEENS])), 0);
  assert.equal(advise(table, 0, id => String(id)).text, `scarta ${String(LAST)}`);
});

test('bots finish every game, one is left or the fewest points win a single hand', () => {
  for (const [seats, quick] of [[2, false], [4, false], [3, true]] as const) {
    const shuffle = repeated(`game ${String(seats)}`);
    let game = RAMINO.begin(seats, quick, shuffle);
    for (let plays = 0; !RAMINO.over(game); plays += 1) {
      assert.ok(plays < 5000, 'the game never ends');
      const turn = RAMINO.turn(game);
      game = turn === null ? RAMINO.next(game, shuffle) : RAMINO.play(game, turn, RAMINO.decide(RAMINO.table(game, turn), turn, []));
    }
    const [winner] = RAMINO.winners(game);
    assert.equal(entry(game.players, winner ?? -1, 'winner').out, false);
  }
});

test('attaching and swapping are not moves of this game', () => {
  assert.deepEqual(RAMINO_KIND.parse({ type: 'take' }), { type: 'take' });
  assert.throws(() => RAMINO_KIND.parse({ type: 'attach', meld: 0, cards: [1] }));
});
