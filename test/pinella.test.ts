import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CARDS, isPinella, type Suit } from '../src/game/french.ts';
import { seatsOf } from '../src/game/seating.ts';
import { swapJoker, longRunOf, makeMeld } from '../src/pinnacola/meld.ts';
import { PINELLA_RULES } from '../src/pinnacola/rules.ts';
import { countOf } from '../src/pinnacola/score.ts';
import type { Game } from '../src/pinnacola/state.ts';
import { PINELLA } from '../src/pinnacola/variant.ts';
import { card, CLUBS, DIAMONDS, grouped, HEARTS, JOKER, repeated, SPADES } from './support.ts';

const { play } = PINELLA_RULES;
const [WILD, OTHER_WILD] = CARDS.map(({ id }) => id).filter(isPinella);

function pinella(): number {
  assert.ok(WILD !== undefined);
  return WILD;
}

function row(ranks: readonly number[], suit: Suit): number[] {
  return ranks.map(rank => card(rank, suit));
}

function table(hand: readonly number[], laid: readonly number[][], owner: number): Game {
  const melds = laid.map(cards => makeMeld(PINELLA, cards)).filter(meld => meld !== null);
  assert.equal(melds.length, laid.length);
  return { players: [{ hand: [...hand] }, { hand: [card(1, HEARTS), card(5, HEARTS)] }], sides: [{ score: 0 }, { score: 0 }], quick: false, dealer: 1, turn: 0, phase: 'draw', stock: [card(11, CLUBS), card(12, CLUBS), card(13, CLUBS)], pile: [], melds, places: melds.map(() => ({ x: 0.5, y: 0.5 })), owners: melds.map(() => owner), draft: [], must: [], fresh: false, before: null, outcome: null, ready: [] };
}

test('two decks without the red twos, and the black ones are wild', () => {
  const game = PINELLA_RULES.begin(4, false, repeated('deal'));
  const every = [...game.stock, ...game.pile, ...game.players.flatMap(({ hand }) => hand)];
  assert.deepEqual([every.length, new Set(every).size, every.filter(isPinella).length, game.players.map(({ hand }) => hand.length)], [104, 104, 4, [13, 13, 13, 13]]);
});

test('the three follows the ace, and one wild card is enough for each meld', () => {
  assert.notEqual(makeMeld(PINELLA, row([1, 3, 4], HEARTS)), null);
  assert.notEqual(makeMeld(PINELLA, row([12, 13, 1], HEARTS)), null);
  assert.equal(makeMeld(PINELLA, row([13, 1, 3], HEARTS)), null);
  assert.equal(makeMeld(PINELLA, [card(5, HEARTS), pinella(), JOKER]), null);
  assert.equal(makeMeld(PINELLA, CARDS.map(({ id }) => id).filter(isPinella)), null);
  assert.deepEqual(makeMeld(PINELLA, [pinella(), card(3, HEARTS), card(4, HEARTS)]), { kind: 'run', suit: HEARTS, start: 3, cards: [card(3, HEARTS), card(4, HEARTS), pinella()] });
});

test('six in a row and four of a kind count twice, but only without wild cards', () => {
  const run = makeMeld(PINELLA, row([3, 4, 5, 6, 7, 8], HEARTS));
  const four = makeMeld(PINELLA, [card(9, SPADES), card(9, HEARTS), card(9, DIAMONDS), card(9, CLUBS)]);
  const dirty = makeMeld(PINELLA, [...row([3, 4, 5, 6, 7], CLUBS), pinella()]);
  assert.ok(run !== null && four !== null && dirty !== null);
  assert.deepEqual([longRunOf(PINELLA, run), longRunOf(PINELLA, dirty)], ['clean', 'dirty']);
  assert.deepEqual(countOf(PINELLA, [run, four, dirty], [JOKER, card(1, SPADES)], 100, true), { cards: 40 + 40 + 50, doubled: 40, pokers: 40, grand: 0, closing: 100, held: 40, unlaid: 0, points: 130 + 80 + 100 - 40 });
});

test('a joker is taken from anybody, a black two only from your own side', () => {
  const [joker, two] = [JOKER, pinella()].map(wild => makeMeld(PINELLA, [card(6, HEARTS), card(7, HEARTS), wild]));
  assert.ok(joker !== undefined && joker !== null && two !== undefined && two !== null);
  assert.deepEqual([swapJoker(PINELLA, joker, card(8, HEARTS), false), swapJoker(PINELLA, two, card(8, HEARTS), true), swapJoker(PINELLA, two, card(8, HEARTS), false), swapJoker(PINELLA, joker, OTHER_WILD ?? 0, true)].map(freed => freed?.cards), [row([6, 7, 8], HEARTS), row([6, 7, 8], HEARTS), undefined, undefined]);
  const game = { ...table([card(8, HEARTS), card(9, CLUBS), card(3, CLUBS)], [[card(6, HEARTS), card(7, HEARTS), pinella()]], 1), phase: 'play' as const };
  assert.throws(() => play(game, 0, { type: 'swap', meld: 0, card: card(8, HEARTS) }), /pinella degli avversari/);
});

test('nobody can start in three, since sides are made of two', () => {
  assert.deepEqual(seatsOf('pinella'), [2, 4]);
});

test('when nobody closes, whoever laid nothing pays only the cards in hand', () => {
  const { held, unlaid, points } = countOf(PINELLA, [], [JOKER, card(1, SPADES)], 0, false);
  assert.deepEqual([held, unlaid, points], [40, 0, -40]);
});

test('closing asks for nothing, pays double in one go, and costs 200 to whoever laid nothing', () => {
  const first = table(row([5, 6, 7], HEARTS), [], 0);
  const ended = play(play(play(first, 0, { type: 'draw' }), 0, { type: 'stage', groups: grouped([row([5, 6, 7], HEARTS)]), live: false }), 0, { type: 'discard', card: card(13, CLUBS) });
  assert.deepEqual(ended.outcome?.counts.map(({ closing, held, unlaid, points }) => [closing, held, unlaid, points]), [[200, 0, 0, 220], [0, 0, 200, -200]]);
  const later = play(play(table([card(8, HEARTS)], [row([5, 6, 7], HEARTS)], 0), 0, { type: 'draw' }), 0, { type: 'attach', meld: 0, cards: [card(8, HEARTS)] });
  assert.equal(play(later, 0, { type: 'discard', card: card(13, CLUBS) }).outcome?.counts[0]?.closing, 100);
});

test('a whole suit from ace to ace wins the match', () => {
  const game = { ...table([card(1, SPADES) + 52, card(9, CLUBS)], [row([1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], SPADES)], 0), phase: 'play' as const };
  const ended = play(game, 0, { type: 'attach', meld: 0, cards: [card(1, SPADES) + 52] });
  assert.deepEqual([ended.phase, ended.outcome?.winners], ['over', [0]]);
});
