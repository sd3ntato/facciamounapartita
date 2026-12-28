import assert from 'node:assert/strict';
import test from 'node:test';
import { CHIPS, ENTRY, isMarket, LOSERS, prizesOf } from '../src/fair/course.ts';
import { decide } from '../src/fair/decide.ts';
import { FIGURES } from '../src/fair/figures.ts';
import type { Play } from '../src/fair/moves.ts';
import { MERCANTE } from '../src/fair/rules.ts';
import type { Game } from '../src/fair/state.ts';
import { entry } from '../src/game/errors.ts';
import { MERCANTE_KIND } from '../src/worker/mercante.ts';
import { repeated } from './support.ts';

const SEATS = 5;
const PASS: Play = { type: 'pass' };

function raise(by: 1 | 5 | 10): Play {
  return { type: 'raise', by };
}

function begun(seed = 'fair'): Game {
  return MERCANTE.begin(SEATS, true, repeated(seed));
}

function step(now: Game, play: (game: Game, seat: number) => Play): Game {
  const turn = MERCANTE.turn(now);
  return turn === null ? MERCANTE.proceed(now) : MERCANTE.play(now, turn, play(now, turn));
}

function until(start: Game, reached: (game: Game) => boolean, play: (game: Game, seat: number) => Play): Game {
  let now = start;
  while (!reached(now)) now = step(now, play);
  return now;
}

const bot = (game: Game, seat: number): Play => decide(MERCANTE.table(game, seat), seat);

function chipsIn({ players, pot, prizes }: Game): number {
  const paid = prizes.reduce((sum, { chips }) => sum + chips, 0);
  return pot - paid + players.reduce((sum, { chips }) => sum + chips, 0);
}

test('everybody pays the entry, gets three figures, and the first after the dealer bids on five', () => {
  const now = begun();
  assert.deepEqual([now.pot, now.turn, now.phase, now.stock.length, now.lot?.cards.length], [SEATS * ENTRY, 0, 'bid', 20, 5]);
  assert.ok(now.players.every(({ hand, chips }) => hand.length === 3 && chips === CHIPS - ENTRY));
});

test('the highest bid takes the lot and pays the pot, and whoever passes is out of that lot', () => {
  let now = begun();
  const cards = entry([now.lot], 0, 'lot')?.cards ?? [];
  for (const play of [raise(5), PASS, raise(1), PASS, PASS, PASS]) now = MERCANTE.play(now, now.turn, play);
  assert.deepEqual([now.phase, now.lot?.best], ['sold', { seat: 2, amount: 6 }]);
  now = MERCANTE.proceed(now);
  assert.deepEqual([now.pot, now.players[2]?.chips, now.players[2]?.hand.slice(-5), now.turn, now.lots], [56, 84, cards, 1, 2]);
});

test('nobody bids more than the chips they have, and a rival who cannot raise is not asked', () => {
  const now = begun();
  entry(now.players, 0, 'player').chips = 4;
  assert.throws(() => MERCANTE.play(now, 0, raise(5)), /abbastanza/u);
  for (const player of now.players.slice(1)) player.chips = 1;
  assert.equal(MERCANTE.play(now, 0, raise(1)).phase, 'sold');
});

test('a lot nobody wants stays with the merchant, and so does its prize', () => {
  const now = until(begun(), MERCANTE.over, () => PASS);
  const held = now.players.flatMap(({ hand }) => hand);
  assert.equal(now.pot, SEATS * ENTRY);
  for (const { card, seat } of now.prizes) assert.equal(seat !== null, held.includes(card));
});

test('at the market a figure is sold to the others, and the chips go to its owner', () => {
  let now = until(begun(), ({ phase }) => phase === 'market', bot);
  assert.ok(isMarket(now.drawn));
  const seller = now.turn;
  const card = entry(entry(now.players, seller, 'player').hand, 0, 'card');
  const before = entry(now.players, seller, 'player').chips;
  const pot = now.pot;
  now = MERCANTE.play(now, seller, { type: 'offer', card });
  assert.notEqual(now.turn, seller);
  const buyer = now.turn;
  now = MERCANTE.play(now, buyer, raise(1));
  now = until(now, ({ phase }) => phase === 'sold', () => PASS);
  assert.notEqual(now.turn, seller);
  now = MERCANTE.proceed(now);
  assert.deepEqual([now.pot, now.players[seller]?.chips, now.players[seller]?.hand.includes(card), now.players[buyer]?.hand.includes(card)], [pot, before + 1, false, true]);
});

test('the figures that lose leave the hands, and the last four share the whole pot from the smallest', () => {
  const now = until(begun('prizes'), MERCANTE.over, bot);
  assert.deepEqual(now.prizes.map(({ card }) => card), now.draws.slice(LOSERS));
  assert.deepEqual(now.prizes.map(({ chips }) => chips), prizesOf(now.pot));
  assert.ok(now.players.flatMap(({ hand }) => hand).every(id => now.draws.slice(LOSERS).includes(id)));
  assert.deepEqual(prizesOf(159), [15, 31, 47, 66]);
});

test('no chip appears or disappears in a whole game, and the most chips win', () => {
  for (const seed of ['one', 'two', 'three', 'four']) {
    const now = until(begun(seed), game => {
      assert.equal(chipsIn(game), SEATS * CHIPS);
      return MERCANTE.over(game);
    }, bot);
    const best = Math.max(...now.players.map(({ chips }) => chips));
    for (const seat of now.outcome?.winners ?? []) assert.equal(now.players[seat]?.chips, best);
  }
});

test('a blind lot, the draws to come and the cards of the others stay hidden', () => {
  const now = until(begun(), ({ lots }) => lots === 2, bot);
  const seen = MERCANTE.table(now, 0);
  assert.deepEqual([seen.lot?.cards, seen.lot?.size, seen.drawn, seen.hand], [null, 5, [], now.players[0]?.hand]);
  assert.ok(!JSON.stringify(seen).includes(JSON.stringify(now.draws.slice(LOSERS)).slice(1, -1)));
  assert.equal(MERCANTE.table(now, null).hand, null);
});

test('the server only reads bids there are chips for and figures that exist', () => {
  assert.deepEqual(MERCANTE_KIND.parse({ type: 'raise', by: 5 }), { type: 'raise', by: 5 });
  assert.throws(() => MERCANTE_KIND.parse({ type: 'raise', by: 3 }));
  assert.throws(() => MERCANTE_KIND.parse({ type: 'offer', card: FIGURES.length }));
});
