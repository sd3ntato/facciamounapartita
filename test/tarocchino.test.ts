import assert from 'node:assert/strict';
import test from 'node:test';
import { entry } from '../src/game/errors.ts';
import { shufflesOf } from '../src/game/random.ts';
import { ACE, ANGEL, BEGATO, cardAt, DECK, FOOL, holder, IDS, JACK, KING, KNIGHT, MOON, MOORISH, playable, pointsIn, QUEEN, SUN, TRUMP, WORLD } from '../src/tarocchino/cards.ts';
import { newGame } from '../src/tarocchino/deal.ts';
import { burials } from '../src/tarocchino/decide.ts';
import { meldsIn } from '../src/tarocchino/melds.ts';
import { collect, perform } from '../src/tarocchino/play.ts';
import { TAROCCHINO } from '../src/tarocchino/rules.ts';
import { pilesOf } from '../src/tarocchino/score.ts';
import type { Game } from '../src/tarocchino/state.ts';
import { tableView } from '../src/tarocchino/table.ts';

const [SWORDS, CUPS] = [0, 1];

function trumps(...ranks: readonly number[]): number[] {
  return ranks.map(rank => cardAt(rank, TRUMP));
}

function rows(ids: readonly number[]): (string | number)[] {
  return meldsIn(ids).rows.flatMap(({ kind, size }) => [kind, size]);
}

function start(): Game {
  return newGame(4, false, shufflesOf('tarocchino'));
}

void test('sixty-two cards hold eighty-seven points', () => {
  assert.equal(DECK.length, 62);
  assert.equal(pointsIn(IDS), 87);
  assert.equal(new Set(DECK.map(({ file }) => file)).size, 62);
});

void test('the grande follows the examples of the rules', () => {
  assert.deepEqual(rows([ANGEL, WORLD, MOON, ...trumps(16)]), ['grande', 4]);
  assert.deepEqual(rows([ANGEL, FOOL, MOON, BEGATO, ...trumps(16, 15, 13, 12)]), ['grande', 8]);
  assert.deepEqual(rows([ANGEL, WORLD, SUN, MOON, FOOL, BEGATO, ...trumps(16, 13)]), ['grande', 7]);
  assert.deepEqual(rows([ANGEL, WORLD, BEGATO, FOOL, ...trumps(15, 14)]), ['grande', 4]);
  assert.deepEqual(rows([ANGEL, FOOL, SUN, BEGATO, ...trumps(15, 14)]), ['grande', 6]);
  assert.deepEqual(rows([ANGEL, WORLD]), []);
});

void test('suits, moors and aces make rows with the two wild cards', () => {
  const king = cardAt(KING, SWORDS);
  assert.deepEqual(rows([king, FOOL, BEGATO, cardAt(ACE, SWORDS)]), []);
  assert.deepEqual(rows([king, cardAt(KNIGHT, SWORDS), cardAt(JACK, SWORDS)]), ['spade', 3]);
  assert.deepEqual(rows([king, cardAt(QUEEN, SWORDS), BEGATO, cardAt(ACE, SWORDS)]), ['spade', 4]);
  assert.deepEqual(rows([...MOORISH.slice(0, 2), BEGATO]), ['mori', 3]);
  assert.deepEqual(rows([0, 1, 2, 3].map(suit => cardAt(ACE, suit)).concat(FOOL, BEGATO)), ['assi', 6]);
});

void test('three sets or three rows count double', () => {
  const faces = (rank: number, count: number): number[] => [0, 1, 2, 3].slice(0, count).map(suit => cardAt(rank, suit));
  assert.equal(meldsIn([...faces(KING, 3), ...faces(QUEEN, 0)]).points, 17);
  assert.equal(meldsIn([ANGEL, WORLD, BEGATO, ...faces(QUEEN, 4), ...faces(JACK, 3)]).points, (18 + 28 + 12) * 2 + 10);
});

void test('suit first, then trumps, the fool whenever, and the last moor wins', () => {
  const hand = [cardAt(7, CUPS), BEGATO, FOOL];
  assert.deepEqual(playable(hand, [{ seat: 0, card: cardAt(KING, CUPS) }]), [cardAt(7, CUPS), FOOL]);
  assert.deepEqual(playable(hand, [{ seat: 0, card: cardAt(KING, SWORDS) }]), [BEGATO, FOOL]);
  assert.deepEqual(playable(hand, [{ seat: 0, card: FOOL }]), hand);
  const [one, other] = [entry(MOORISH, 3, 'moor'), entry(MOORISH, 0, 'moor')];
  assert.equal(holder([{ seat: 0, card: one }, { seat: 1, card: other }, { seat: 2, card: FOOL }])?.seat, 1);
  assert.equal(holder([{ seat: 0, card: FOOL }, { seat: 1, card: cardAt(6, CUPS) }, { seat: 2, card: cardAt(7, CUPS) }])?.seat, 1);
});

void test('the dealer discards two cards, never a five point one', () => {
  const game = start();
  const { hand } = entry(game.players, 3, 'player');
  assert.deepEqual([game.turn, hand.length], [3, 17]);
  const heavy = IDS.find(id => hand.includes(id) && !burials(hand).includes(id));
  if (heavy !== undefined) assert.throws(() => perform(game, 3, { type: 'bury', cards: [heavy, entry(burials(hand), 0, 'card')] }), /non si scartano/);
  perform(game, 3, { type: 'bury', cards: burials(hand).slice(0, 2) });
  assert.deepEqual([game.phase, game.turn, tableView(game, 0).buried.length, tableView(game, 3).buried.length], ['play', 0, 0, 2]);
});

void test('the fool stays with who played it, who gives a worthless card back', () => {
  const game = start();
  Object.assign(game, { phase: 'taken', trick: [{ seat: 0, card: cardAt(KING, CUPS) }, { seat: 1, card: FOOL }, { seat: 2, card: cardAt(6, CUPS) }, { seat: 3, card: cardAt(8, CUPS) }] });
  Object.assign(entry(game.players, 1, 'player'), { won: [cardAt(7, SWORDS), cardAt(ACE, SWORDS), cardAt(QUEEN, SWORDS), cardAt(JACK, SWORDS)], tricks: 1 });
  collect(game);
  const [even, odd] = pilesOf({ ...game, stock: [] });
  assert.ok(odd !== undefined && odd.includes(FOOL) && !odd.includes(cardAt(7, SWORDS)));
  assert.deepEqual([even?.length, odd.length], [4, 4]);
});

void test('whole hands between bots keep the deck and share the points', () => {
  for (let round = 0; round < 15; round += 1) {
    let game = TAROCCHINO.begin(4, true, shufflesOf(`mano ${String(round)}`));
    for (let step = 0; game.phase !== 'over'; step += 1) {
      assert.ok(step < 200, 'the hand never ends');
      const turn = TAROCCHINO.turn(game);
      game = turn === null ? TAROCCHINO.proceed(game) : TAROCCHINO.play(game, turn, TAROCCHINO.decide(TAROCCHINO.table(game, turn), turn, []));
      assert.equal(new Set([...game.players.flatMap(({ hand, won }) => [...hand, ...won]), ...game.stock, ...game.trick.map(({ card }) => card)]).size, 62);
    }
    const sides = game.outcome?.sides ?? [];
    assert.equal(entry(sides, 0, 'side').cards + entry(sides, 1, 'side').cards, 87);
    assert.equal(entry(sides, 0, 'side').last + entry(sides, 1, 'side').last, 6);
  }
});
