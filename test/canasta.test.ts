import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advise } from '../src/canasta/advise.ts';
import { canastaOf, isRedThree, makeMeld } from '../src/canasta/meld.ts';
import type { Play } from '../src/canasta/moves.ts';
import { CANASTA_RULES } from '../src/canasta/rules.ts';
import { openingAt } from '../src/canasta/score.ts';
import type { Game } from '../src/canasta/state.ts';
import { card, CLUBS, DIAMONDS, grouped, HEARTS, JOKER, OTHER_JOKER, repeated, SPADES, twin } from './support.ts';

const { play } = CANASTA_RULES;
const LAST = card(4, CLUBS);
const SPARE = card(5, CLUBS);
const TWO = card(2, CLUBS);
const ACES = [card(1, SPADES), card(1, HEARTS), card(1, CLUBS)];
const KINGS = [card(13, SPADES), card(13, HEARTS), card(13, CLUBS), card(13, DIAMONDS), twin(13, SPADES), twin(13, HEARTS), twin(13, CLUBS)];
const QUEENS = [card(12, SPADES), card(12, HEARTS), card(12, CLUBS), card(12, DIAMONDS), twin(12, SPADES), twin(12, HEARTS), JOKER];
const BLACK = [card(3, SPADES), card(3, CLUBS), twin(3, SPADES)];
const RED = card(3, HEARTS);

interface Laid {
  readonly own: readonly number[][];
  readonly theirs: readonly number[][];
}

const NOTHING: Laid = { own: [], theirs: [] };

function table(hand: readonly number[], pile: readonly number[], phase: 'draw' | 'play', { own, theirs }: Laid): Game {
  const melds = [...own, ...theirs].map(cards => makeMeld(cards)).filter(meld => meld !== null);
  assert.equal(melds.length, own.length + theirs.length);
  return { players: [{ hand: [...hand], laid: own.length > 0 }, { hand: [card(10, HEARTS), card(6, HEARTS)], laid: theirs.length > 0 }], sides: [{ threes: [], score: 0 }, { threes: [], score: 0 }], quick: false, dealer: 1, turn: 0, phase, stock: [card(9, CLUBS), card(9, HEARTS), card(9, SPADES)], pile: [...pile], frozen: false, melds, places: melds.map(() => ({ x: 0.5, y: 0.5 })), owners: melds.map((_, index) => (index < own.length ? 0 : 1)), draft: [], begun: melds.length, shared: false, outcome: null, ready: [] };
}

function staging(groups: readonly number[][]): Play {
  return { type: 'stage', groups: grouped(groups), live: false };
}

test('eleven cards each in four and fifteen in two, with the red threes already laid and replaced', () => {
  for (const [seats, cards] of [[4, 11], [2, 15]] as const) {
    for (let deal = 0; deal < 20; deal += 1) {
      const game = CANASTA_RULES.begin(seats, false, repeated(`deal ${String(deal)}`));
      assert.ok(game.players.every(({ hand }) => hand.length === cards && !hand.some(isRedThree)));
      assert.equal(game.pile.length + game.stock.length + game.sides.flatMap(({ threes }) => threes).length + seats * cards, 108);
    }
  }
});

test('the first melds need more points as the score grows', () => {
  assert.deepEqual([-5, 0, 1495, 1500, 2995, 3000].map(openingAt), [15, 50, 50, 90, 90, 120]);
  const kings = play(table([...KINGS.slice(0, 3), LAST, SPARE], [], 'play', NOTHING), 0, staging([KINGS.slice(0, 3)]));
  assert.throws(() => play(kings, 0, { type: 'discard', card: LAST }), /servono 50 punti: qui ce ne sono 30/);
  const aces = play(table([...ACES, LAST, SPARE], [], 'play', NOTHING), 0, staging([ACES]));
  assert.equal(play(aces, 0, { type: 'discard', card: LAST }).melds.length, 1);
});

test('at most three wild cards, with two natural ones, and never on the threes', () => {
  const wilds = [JOKER, OTHER_JOKER, TWO];
  assert.deepEqual([[...KINGS.slice(0, 2), ...wilds], [...KINGS.slice(0, 3), ...wilds, twin(2, CLUBS)], [KINGS[0] ?? 0, ...wilds], [...BLACK, TWO], BLACK].map(cards => makeMeld(cards) !== null), [true, false, false, false, true]);
  assert.deepEqual([KINGS, QUEENS, KINGS.slice(1)].map(cards => canastaOf({ cards })), ['natural', 'mixed', null]);
});

test('the pile is taken whole with a natural pair, and opens with the melds laid beside it', () => {
  const pile = [card(8, HEARTS), RED, card(13, CLUBS)];
  const game = table([...KINGS.slice(0, 2), ...ACES, LAST], pile, 'draw', NOTHING);
  assert.throws(() => play(structuredClone(game), 0, { type: 'take' }), /servono 50 punti: qui ce ne sono 30/);
  const taken = play(play(game, 0, staging([ACES])), 0, { type: 'take' });
  assert.deepEqual([taken.melds.length, taken.pile, taken.players[0]?.hand, taken.sides[0]?.threes], [2, [], [LAST, card(8, HEARTS)], [RED]]);
});

test('a natural card with a wild one takes only a pile that is not frozen, after opening', () => {
  const hand = [card(13, SPADES), TWO, LAST, SPARE];
  const pile = [card(8, HEARTS), card(13, CLUBS)];
  const open = { own: [ACES], theirs: [] };
  assert.equal(play(table(hand, pile, 'draw', open), 0, { type: 'take' }).melds.length, 2);
  assert.throws(() => play(table(hand, pile, 'draw', NOTHING), 0, { type: 'take' }), /due carte uguali/);
  assert.throws(() => play({ ...table(hand, pile, 'draw', open), frozen: true }, 0, { type: 'take' }), /due carte uguali/);
});

test('a card of a laid rank takes the pile, unless it is frozen', () => {
  const laid = { own: [ACES], theirs: [] };
  const taken = play(table([LAST, SPARE], [card(8, HEARTS), card(1, DIAMONDS)], 'draw', laid), 0, { type: 'take' });
  assert.deepEqual([taken.melds[0]?.cards.length, taken.players[0]?.hand.length], [4, 3]);
  assert.throws(() => play({ ...table([LAST, SPARE], [card(8, HEARTS), card(1, DIAMONDS)], 'draw', laid), frozen: true }, 0, { type: 'take' }), /due carte uguali/);
});

test('a wild card freezes the pile and a black three stops it for a turn', () => {
  const frozen = play(table([TWO, LAST, SPARE], [card(8, HEARTS)], 'play', NOTHING), 0, { type: 'discard', card: TWO });
  assert.equal(frozen.frozen, true);
  assert.throws(() => play(frozen, 1, { type: 'take' }), /matta in cima/);
  const stopped = play(table([card(3, CLUBS), LAST, SPARE], [card(8, HEARTS)], 'play', NOTHING), 0, { type: 'discard', card: card(3, CLUBS) });
  assert.equal(stopped.frozen, false);
  assert.throws(() => play(stopped, 1, { type: 'take' }), /tre nero in cima/);
});

test('in two each turn draws two cards, and a red three is replaced', () => {
  const drawn = play({ ...table([LAST, SPARE], [], 'draw', NOTHING), stock: [card(9, CLUBS), card(9, HEARTS), RED, card(9, SPADES)] }, 0, { type: 'draw' });
  assert.deepEqual([drawn.players[0]?.hand.length, drawn.stock.length, drawn.sides[0]?.threes], [4, 1, [RED]]);
});

test('two canastas close in two, and the black threes go down only then', () => {
  assert.throws(() => play(table([LAST], [], 'play', { own: [KINGS, ACES], theirs: [] }), 0, { type: 'attach', meld: 0, cards: [LAST] }), /non si attaccano/);
  assert.throws(() => play(play(table([...BLACK, LAST, SPARE], [], 'play', { own: [KINGS, QUEENS], theirs: [] }), 0, staging([BLACK])), 0, { type: 'discard', card: LAST }), /solo per chiudere/);
  const ended = play(play(table([...BLACK, LAST], [], 'play', { own: [KINGS, QUEENS], theirs: [] }), 0, staging([BLACK])), 0, { type: 'discard', card: LAST });
  assert.deepEqual(ended.outcome?.counts, [
    { cards: 70 + 60 + 50 + 15, natural: 500, mixed: 300, threes: 0, closing: 100, held: 0, points: 1095 },
    { cards: 0, natural: 0, mixed: 0, threes: 0, closing: 0, held: 15, points: -15 },
  ]);
});

test('laying the whole hand in one turn is worth two hundred, and needs no opening', () => {
  const staged = play({ ...table([...KINGS, ...QUEENS, LAST], [], 'play', NOTHING), sides: [{ threes: [RED], score: 3000 }, { threes: [RED], score: 0 }] }, 0, staging([KINGS, QUEENS]));
  const ended = play(staged, 0, { type: 'discard', card: LAST });
  assert.deepEqual(ended.outcome?.counts.map(({ closing, threes }) => [closing, threes]), [[200, 100], [0, -100]]);
});

test('a red three as the last card of the stock ends the hand', () => {
  const ended = play({ ...table([LAST, SPARE], [], 'draw', NOTHING), stock: [RED] }, 0, { type: 'draw' });
  assert.deepEqual([ended.phase, ended.outcome?.closer, ended.sides[0]?.score], ['scored', null, -110]);
});

test('the black threes do not open with the pile, and the advice takes them back', () => {
  const game = table([...ACES.slice(0, 2), ...BLACK, ...KINGS.slice(0, 3), LAST, SPARE], [twin(1, DIAMONDS)], 'draw', NOTHING);
  assert.throws(() => play(play(structuredClone(game), 0, staging([ACES.slice(0, 2), BLACK])), 0, { type: 'take' }), /solo per chiudere/);
  const staged = play(table([...BLACK, LAST, SPARE], [], 'play', { own: [KINGS], theirs: [] }), 0, staging([BLACK]));
  assert.deepEqual(advise(CANASTA_RULES.table(staged, 0), 0, String), { text: 'riprendi in mano le carte segnate', cards: BLACK, spot: null });
});

test('the whole hand laid ends it, also when the pile is taken after, and the advice has nothing to add', () => {
  const own = { own: [KINGS, QUEENS], theirs: [] };
  const shown = { ...CANASTA_RULES.table(table(ACES, [], 'play', own), 0), draft: grouped([ACES]) };
  assert.equal(advise(shown, 0, String).text, 'hai calato tutte le carte');
  const taken = play(play(table(ACES, [twin(13, DIAMONDS)], 'draw', own), 0, staging([ACES])), 0, { type: 'take' });
  assert.equal(taken.outcome?.closer, 0);
});
