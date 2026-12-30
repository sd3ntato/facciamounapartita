import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Suit } from '../src/game/french.ts';
import { advise } from '../src/pinnacola/advise.ts';
import { longRunOf, makeMeld } from '../src/pinnacola/meld.ts';
import type { Play } from '../src/pinnacola/moves.ts';
import { PINNACOLA_RULES } from '../src/pinnacola/rules.ts';
import type { Game } from '../src/pinnacola/state.ts';
import { PINNACOLA } from '../src/pinnacola/variant.ts';
import { card, CLUBS, DIAMONDS, grouped, HEARTS, JOKER, OTHER_JOKER, repeated, SPADES } from './support.ts';

const { play } = PINNACOLA_RULES;
const LAST = card(2, CLUBS);
const SPARE = card(13, CLUBS);
const NINES = [card(9, SPADES), card(9, HEARTS), card(9, DIAMONDS), card(9, CLUBS)];
const HELD = [card(3, SPADES), card(4, SPADES)];

function row(from: number, to: number, suit: Suit): number[] {
  return Array.from({ length: to - from + 1 }, (_, index) => card(from + index, suit));
}

function table(hand: readonly number[], pile: readonly number[], phase: 'draw' | 'play', laid: readonly number[][], owner: number): Game {
  const melds = laid.map(cards => makeMeld(PINNACOLA, cards)).filter(meld => meld !== null);
  assert.equal(melds.length, laid.length);
  return { players: [{ hand: [...hand] }, { hand: [card(1, HEARTS), card(5, HEARTS)] }], sides: [{ score: 0 }, { score: 0 }], quick: false, dealer: 1, turn: 0, phase, stock: [card(11, CLUBS), card(12, CLUBS)], pile: [...pile], melds, places: melds.map(() => ({ x: 0.5, y: 0.5 })), owners: melds.map(() => owner), draft: [], must: [], fresh: false, before: null, outcome: null, ready: [] };
}

function staging(groups: readonly number[][]): Play {
  return { type: 'stage', groups: grouped(groups), live: false };
}

test('thirteen cards each and one discard, two decks with four jokers', () => {
  const game = PINNACOLA_RULES.begin(4, false, repeated('deal'));
  assert.deepEqual([game.players.map(({ hand }) => hand.length), game.pile.length, game.stock.length], [[13, 13, 13, 13], 1, 55]);
});

test('a discard comes with all the later ones, and has to be laid in the same turn', () => {
  const pile = [SPARE, card(5, SPADES), card(8, HEARTS)];
  const taken = play(table([...HELD, LAST], pile, 'draw', [], 0), 0, { type: 'take', card: card(5, SPADES) });
  assert.deepEqual([taken.pile, taken.players[0]?.hand.length], [[SPARE], 5]);
  assert.throws(() => play(structuredClone(taken), 0, { type: 'discard', card: LAST }), /presa dagli scarti/);
  assert.throws(() => play(structuredClone(taken), 0, { type: 'discard', card: card(5, SPADES) }), /non scartata/);
  const ended = play(play(structuredClone(taken), 0, staging([[...HELD, card(5, SPADES)]])), 0, { type: 'discard', card: LAST });
  assert.deepEqual([ended.melds.length, ended.pile, ended.players[0]?.hand, ended.turn], [1, [SPARE, LAST], [card(8, HEARTS)], 1]);
  const undone = play(taken, 0, { type: 'undo' });
  assert.deepEqual([undone.phase, undone.pile, undone.players[0]?.hand.length], ['draw', pile, 3]);
});

test('a joker on the table goes for the real card, even from the others, and is laid again at once', () => {
  const swapped = play(table([card(8, HEARTS), ...HELD, LAST, SPARE], [], 'play', [[card(6, HEARTS), card(7, HEARTS), JOKER]], 1), 0, { type: 'swap', meld: 0, card: card(8, HEARTS) });
  assert.deepEqual([swapped.melds[0]?.cards, swapped.must], [row(6, 8, HEARTS), [JOKER]]);
  assert.throws(() => play(structuredClone(swapped), 0, { type: 'discard', card: LAST }), /jolly preso va giocato/);
  assert.equal(play(play(swapped, 0, staging([[...HELD, JOKER]])), 0, { type: 'discard', card: LAST }).turn, 1);
});

test('nothing is added to what the others laid', () => {
  assert.throws(() => play(table([card(8, HEARTS), LAST, SPARE], [], 'play', [row(5, 7, HEARTS)], 1), 0, { type: 'attach', meld: 0, cards: [card(8, HEARTS)] }), /degli avversari/);
});

test('one joker for each meld, or jokers alone', () => {
  assert.equal(makeMeld(PINNACOLA, [card(6, HEARTS), JOKER, OTHER_JOKER]), null);
  assert.notEqual(makeMeld(PINNACOLA, [JOKER, OTHER_JOKER, JOKER + 2]), null);
  assert.deepEqual([row(3, 9, HEARTS), [...row(3, 8, HEARTS), JOKER], row(3, 8, HEARTS)].map(cards => { const meld = makeMeld(PINNACOLA, cards); return meld === null ? undefined : longRunOf(PINNACOLA, meld); }), ['clean', 'dirty', null]);
});

test('closing needs a pinnacola and a poker', () => {
  assert.throws(() => play(table([LAST], [], 'play', [row(3, 9, HEARTS)], 0), 0, { type: 'discard', card: LAST }), /una pinnacola e un poker/);
  const ended = play(table([LAST], [], 'play', [row(3, 9, HEARTS), NINES], 0), 0, { type: 'discard', card: LAST });
  const cards = 3 * 5 + 4 * 10 + 4 * 10;
  assert.deepEqual(ended.outcome?.counts, [
    { cards, doubled: cards, pokers: 80, grand: 0, closing: 100, held: 0, unlaid: 0, points: 2 * cards + 180 },
    { cards: 0, doubled: 0, pokers: 0, grand: 0, closing: 0, held: 20, unlaid: 0, points: -20 },
  ]);
});

test('with a joker the pinnacola is enough to close, and doubles nothing', () => {
  const ended = play(table([LAST], [], 'play', [[...row(3, 8, HEARTS), JOKER], NINES], 0), 0, { type: 'discard', card: LAST });
  assert.deepEqual([ended.outcome?.closer, ended.outcome?.counts[0]?.doubled], [0, 0]);
});

test('a whole suit from ace to ace wins the game', () => {
  const ended = play(table([card(1, SPADES) + 52, LAST, SPARE], [], 'play', [row(1, 13, SPADES)], 0), 0, { type: 'attach', meld: 0, cards: [card(1, SPADES) + 52] });
  assert.deepEqual([ended.phase, ended.outcome?.winners, ended.outcome?.counts[0]?.grand], ['over', [0], 1500]);
});

test('the hand ends with the turn that draws the last card', () => {
  const game = { ...table([LAST, SPARE], [], 'draw', [], 0), stock: [card(11, CLUBS)] };
  const ended = play(play(game, 0, { type: 'draw' }), 0, { type: 'discard', card: LAST });
  assert.deepEqual([ended.phase, ended.outcome?.closer], ['scored', null]);
});

test('the advice keeps its plan while a run with a joker is laid one card at a time', () => {
  const clubs = row(7, 9, CLUBS).map(id => id + 52);
  const whole = [JOKER, ...clubs];
  const game = table([...whole, card(1, HEARTS), card(4, DIAMONDS), card(6, SPADES)], [], 'play', [], 0);
  const plan = advise(PINNACOLA, PINNACOLA_RULES.table(game, 0), 0, String).cards;
  assert.deepEqual([...plan].sort(), [...whole].sort());
  for (let laid = 1; laid < plan.length; laid += 1) {
    const staged = play(structuredClone(game), 0, staging([plan.slice(0, laid)]));
    assert.deepEqual([...advise(PINNACOLA, PINNACOLA_RULES.table(staged, 0), 0, String).cards].sort(), [...whole].sort());
  }
});

test('the advice keeps the taken card in its plan when a part of the run already stands', () => {
  const run = row(5, 7, SPADES);
  const top = card(9, SPADES);
  const game = table([...run, JOKER, card(1, HEARTS), card(3, DIAMONDS), card(13, CLUBS), card(11, HEARTS)], [top], 'draw', [], 0);
  const taken = play(game, 0, { type: 'take', card: top });
  const staged = play(taken, 0, staging([run]));
  assert.deepEqual([...advise(PINNACOLA, PINNACOLA_RULES.table(staged, 0), 0, String).cards].sort(), [...run, JOKER, top].sort());
});
