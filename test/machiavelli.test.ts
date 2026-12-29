import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cardsOf } from '../src/game/laid.ts';
import { ponder } from '../src/machiavelli/decide.ts';
import type { Play } from '../src/machiavelli/moves.ts';
import { MACHIAVELLI_RULES } from '../src/machiavelli/rules.ts';
import { solve } from '../src/machiavelli/solve.ts';
import type { Game } from '../src/machiavelli/state.ts';
import { tableView } from '../src/machiavelli/table.ts';
import { card, CLUBS, DIAMONDS, grouped, HEARTS, repeated, SPADES, twin } from './support.ts';

const { play } = MACHIAVELLI_RULES;
const RUN = [card(4, CLUBS), card(5, CLUBS), card(6, CLUBS), card(7, CLUBS)];
const SEVENS = [card(7, HEARTS), card(7, DIAMONDS)];
const OTHER = card(12, SPADES);
const NEXT = card(9, HEARTS);

function table(hand: readonly number[], settled: readonly number[][], stock: readonly number[]): Game {
  const groups = grouped(settled);
  return { players: [{ hand: [...hand], score: 0 }, { hand: [card(1, SPADES), card(2, HEARTS)], score: 0 }], quick: false, dealer: 1, turn: 0, phase: 'play', stock: [...stock], settled: groups, draft: groups, passes: 0, outcome: null, ready: [] };
}

function staging(groups: readonly number[][]): Play {
  return { type: 'stage', groups: grouped(groups), live: false };
}

test('two decks without jokers, thirteen cards each', () => {
  const game = MACHIAVELLI_RULES.begin(4, false, repeated('deal'));
  assert.deepEqual([game.players.map(({ hand }) => hand.length), game.stock.length], [[13, 13, 13, 13], 52]);
});

test('a card of the table makes room for those in hand, and the turn passes without drawing', () => {
  const staged = play(table([...SEVENS, OTHER], [RUN], [NEXT]), 0, staging([RUN.slice(0, 3), [card(7, CLUBS), ...SEVENS]]));
  const ended = play(staged, 0, { type: 'done' });
  assert.deepEqual([ended.players[0]?.hand, ended.settled.length, ended.turn, ended.stock.length], [[OTHER], 2, 1, 1]);
});

test('the turn ends only with every group valid and a card of one’s own laid', () => {
  const game = table([...SEVENS, OTHER], [RUN], [NEXT]);
  assert.throws(() => play(structuredClone(game), 0, { type: 'done' }), /cala almeno una carta/);
  assert.throws(() => play(play(structuredClone(game), 0, staging([RUN.slice(0, 2), [card(6, CLUBS), card(7, CLUBS), ...SEVENS]])), 0, { type: 'done' }), /non valida/);
  assert.throws(() => play(structuredClone(game), 0, staging([RUN.slice(0, 3)])), /restano sul tavolo/);
  assert.throws(() => play(structuredClone(game), 0, staging([RUN, [card(1, SPADES)]])), /non sono in mano/);
  assert.throws(() => play(structuredClone(game), 1, { type: 'draw' }), /non è il tuo turno/);
});

test('drawing gives back what was left half done', () => {
  const drawn = play(play(table([...SEVENS, OTHER], [RUN], [NEXT]), 0, staging([RUN, SEVENS])), 0, { type: 'draw' });
  assert.deepEqual([drawn.players[0]?.hand, cardsOf(drawn.settled), drawn.turn], [[...SEVENS, OTHER, NEXT], RUN, 1]);
});

test('without a stock the hand ends when everybody passes in a row', () => {
  const passed = play(table([OTHER], [RUN], []), 0, { type: 'draw' });
  assert.equal(passed.phase, 'play');
  const ended = play(passed, 1, { type: 'draw' });
  assert.deepEqual([ended.phase, ended.outcome], ['scored', { closer: null, penalties: [1, 2], winners: [] }]);
});

test('the others write a point a card, and at twenty the fewest win', () => {
  const game = table([card(8, CLUBS)], [RUN], [NEXT]);
  game.players = game.players.map((player, seat) => ({ ...player, score: seat === 0 ? 5 : 19 }));
  const ended = play(play(game, 0, staging([[...RUN, card(8, CLUBS)]])), 0, { type: 'done' });
  assert.deepEqual([ended.phase, ended.players.map(({ score }) => score), ended.outcome?.winners], ['over', [5, 21], [0]]);
});

test('the solver takes the table apart to lay the most cards', () => {
  const groups = solve(RUN, [...SEVENS, OTHER]);
  assert.deepEqual([...groups?.flat() ?? []].sort(), [...RUN, ...SEVENS].sort());
  assert.equal(solve(RUN.slice(0, 2), [OTHER]), null);
});

test('a run goes from ace to ace, and the bot that grows it can end its turn', () => {
  const run = Array.from({ length: 13 }, (_, index) => card(index + 1, SPADES));
  const game = table([twin(1, SPADES), NEXT], [run], []);
  const staged = play(game, 0, ponder(tableView(game, 0), 0, []));
  assert.equal(cardsOf(staged.draft).length, 14);
  assert.deepEqual(ponder(tableView(staged, 0), 0, []), { type: 'done' });
  assert.equal(play(staged, 0, { type: 'done' }).turn, 1);
});
