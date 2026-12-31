import assert from 'node:assert/strict';
import test from 'node:test';
import { challenged, standing } from '../src/game/daily.ts';
import { entry } from '../src/game/errors.ts';
import { single } from '../src/game/pairing.ts';
import { decide } from '../src/stoppa/decide.ts';
import type { Play } from '../src/stoppa/moves.ts';
import { pointOf, pointsOf, worthOf } from '../src/stoppa/point.ts';
import { STOPPA } from '../src/stoppa/rules.ts';
import type { Game } from '../src/stoppa/state.ts';
import { chipsIn, COINS } from '../src/game/betting.ts';
import { STOPPA_KIND } from '../src/worker/stoppa.ts';
import { repeated } from './support.ts';

const [DENARI, COPPE, SPADE, BASTONI] = [0, 1, 2, 3] as const;
const PASS: Play = { type: 'pass' };
const STAY: Play = { type: 'stay' };

function card(rank: number, suit: number): number {
  return suit * 10 + rank - 1;
}

function raise(by: 1 | 5 | 10): Play {
  return { type: 'raise', by };
}

function begun(): Game {
  return STOPPA.begin(4, false, repeated('stoppa'));
}

function played(game: Game, plays: readonly Play[]): Game {
  return plays.reduce((now, play) => STOPPA.play(now, now.turn, play), game);
}

function chipsAt({ players }: Game): number[] {
  return players.map(({ chips }) => chips);
}

function running(hands: readonly number[][]): Game {
  const game = begun();
  game.contest = 4;
  game.players.forEach((player, seat) => {
    player.hand = [...entry(hands, seat, 'hand')];
    player.fresh = [];
  });
  game.gone = Array.from({ length: 40 }, (_, id) => id).filter(id => !hands.flat().includes(id));
  return STOPPA.proceed({ ...game, phase: 'shown', award: { seat: 3, chips: 24, shown: [[], [], [], []] } });
}

function runOut(game: Game): Game {
  let now = game;
  while (STOPPA.rest(now) !== null) now = STOPPA.proceed(now);
  return now;
}

test('more cards of a suit win, then more points', () => {
  const coppe = pointOf([card(10, COPPE), card(8, COPPE), card(3, COPPE)]);
  const bastoni = pointOf([card(7, BASTONI), card(6, BASTONI), card(1, SPADE)]);
  assert.deepEqual([coppe.length, pointsOf(coppe), bastoni.length, pointsOf(bastoni)], [3, 33, 2, 39]);
  assert.ok(worthOf(coppe) > worthOf(bastoni));
  const ten = pointOf([card(7, SPADE), card(6, SPADE), card(1, SPADE), card(5, SPADE), card(7, COPPE), card(6, COPPE)]);
  assert.deepEqual([ten.length, pointsOf(ten)], [3, 55]);
});

test('three cards each, ten chips in the pots, and the first after the dealer speaks', () => {
  const game = begun();
  assert.deepEqual([game.players.map(({ hand }) => hand.length), chipsAt(game), game.dealer, game.turn, game.stock.length], [[3, 3, 3, 3], [90, 90, 90, 90], 3, 0, 28]);
});

test('when everybody passes the dealer takes the pot without playing', () => {
  const passed = played(begun(), [PASS, PASS, PASS]);
  assert.deepEqual([passed.phase, passed.award], ['shown', { seat: 3, chips: 4, shown: [[], [], [], []] }]);
  const next = STOPPA.proceed(passed);
  assert.deepEqual([chipsAt(next), next.contest, next.players.map(({ hand }) => hand.length)], [[90, 90, 90, 94], 1, [6, 6, 6, 6]]);
});

test('a raise asks everybody still in again, and whoever drops out loses the bet', () => {
  assert.throws(() => played(begun(), [STAY]), /non ha ancora puntato nessuno/);
  const raised = played(begun(), [raise(5), PASS, raise(10), STAY]);
  assert.deepEqual([raised.turn, raised.players.map(({ bet }) => bet)], [0, [5, 0, 15, 15]]);
  assert.throws(() => played(structuredClone(raised), [raise(10)]), /così è troppo/);
  const left = played(raised, [PASS]);
  assert.deepEqual([left.phase, left.award?.chips, left.award?.shown.map(cards => cards.length > 0)], ['shown', 39, [false, false, true, true]]);
});

test('nobody bets more than the poorest player still in can match, and an empty purse goes straight to the cards', () => {
  const poor = begun();
  entry(poor.players, 2, 'player').chips = 3;
  assert.throws(() => played(structuredClone(poor), [raise(5)]), /così è troppo/);
  assert.equal(played(structuredClone(poor), [raise(1), raise(1)]).turn, 2);
  entry(poor.players, 2, 'player').chips = 0;
  entry(poor.players, 3, 'player').chips = 90;
  const next = STOPPA.proceed(played(poor, [PASS, PASS, PASS]));
  assert.deepEqual([next.phase, next.award?.shown.every(cards => cards.length > 0)], ['shown', true]);
});

test('a hand that starts with an empty purse is dealt only once', () => {
  const over = begun();
  Object.assign(over, { phase: 'scored', contest: 4 });
  entry(over.players, 2, 'player').chips = 10;
  const next = STOPPA.next(over, repeated('next'));
  assert.deepEqual([next.phase, next.round], ['shown', 2]);
  assert.equal(STOPPA.next(next, repeated('again')), next);
});

test('the run goes up to the king whatever the suit, skips what is gone, and pays two chips every two cards', () => {
  const game = running([[card(5, DENARI), card(9, COPPE), card(2, SPADE)], [card(6, COPPE), card(10, COPPE), card(3, COPPE)], [card(6, SPADE), card(4, COPPE), card(8, COPPE)], [card(8, SPADE), card(7, BASTONI), card(4, SPADE), card(9, SPADE), card(10, SPADE)]]);
  assert.deepEqual([game.phase, game.turn], ['open', 0]);
  const first = runOut(played(game, [{ type: 'open', card: card(5, DENARI) }]));
  assert.deepEqual([first.run.map(({ seat, card: id }) => [seat, id % 10 + 1]), first.phase, first.turn], [[[0, 5], [1, 6], [3, 7], [3, 8], [3, 9], [3, 10]], 'open', 3]);
  const last = runOut(played(first, [{ type: 'open', card: card(4, SPADE) }]));
  assert.deepEqual([last.phase, last.outcome?.closer, last.outcome?.counts.map(({ stop }) => stop)], ['scored', 3, [-2, -2, -2, 6]]);
});

test('aces are laid together when they start a run, and so are four of a kind', () => {
  const hands = [[card(1, DENARI), card(1, SPADE), card(10, SPADE)], [card(2, DENARI), card(2, COPPE), card(2, SPADE), card(2, BASTONI), card(10, DENARI)], [card(9, DENARI), card(4, DENARI)], [card(8, DENARI), card(5, DENARI)]];
  const game = played(running(hands), [{ type: 'open', card: card(1, SPADE) }]);
  assert.deepEqual(game.run.map(({ card: id }) => id), [card(1, SPADE), card(1, DENARI)]);
  assert.deepEqual(STOPPA.proceed(game).run.length, 6);
});

test('four kings beat a hand without figures, and neither is played', () => {
  const plain = [1, 2, 3, 4, 5, 6, 7].map(rank => card(rank, DENARI));
  const kings = [DENARI, COPPE, SPADE, BASTONI].map(suit => card(10, suit));
  const others = [[card(8, COPPE), card(9, COPPE)], [card(8, SPADE), card(9, SPADE)]];
  const crowned = running([plain, ...others, kings]);
  assert.deepEqual([crowned.outcome?.closer, crowned.outcome?.special, crowned.outcome?.counts.map(({ stop }) => stop)], [3, 'kings', [-6, -2, -2, 10]]);
  const bare = running([others[0] ?? [], plain, others[1] ?? [], [card(8, DENARI)]]);
  assert.deepEqual([bare.outcome?.closer, bare.outcome?.special], [1, 'poor']);
});

test('a round lasts four hands at most, the chips stay the same and the most chips win', () => {
  for (const seed of ['a', 'b', 'c', 'd']) {
    const shuffle = repeated(seed);
    let game = STOPPA.begin(4, false, shuffle);
    while (!STOPPA.over(game)) {
      const turn = STOPPA.turn(game);
      if (turn !== null) game = STOPPA.play(game, turn, decide(STOPPA.table(game, turn), turn));
      else if (STOPPA.rest(game) === null) game = STOPPA.next(game, shuffle);
      else game = STOPPA.proceed(game);
      assert.ok(chipsAt(game).every(chips => chips >= 0));
    }
    const chips = chipsAt(game);
    assert.deepEqual([chips.reduce((sum, own) => sum + own, 0), game.round <= 4], [400, true]);
    for (const winner of STOPPA.winners(game)) assert.equal(chips[winner], Math.max(...chips));
  }
});

test('nobody sees the cards of the others until they are shown', () => {
  const game = begun();
  const table = STOPPA.table(game, 1);
  assert.deepEqual([table.hand, table.players.map(player => Object.keys(player).join()), table.stock], [entry(game.players, 1, 'player').hand, Array.from({ length: 4 }, () => 'cards,chips,bet,standing'), 28]);
  assert.deepEqual([STOPPA.table(game, null).hand, STOPPA.table(game, null).fresh], [null, []]);
});

test('the server only takes the bets there are chips for', () => {
  assert.deepEqual(STOPPA_KIND.parse({ type: 'raise', by: 5 }), { type: 'raise', by: 5 });
  assert.throws(() => STOPPA_KIND.parse({ type: 'raise', by: 7 }));
  assert.throws(() => STOPPA_KIND.parse({ type: 'raise', by: -5 }));
  assert.throws(() => STOPPA_KIND.parse({ type: 'open', card: 40 }));
});

test('the daily challenge is measured against the richest of the others', () => {
  const { game } = challenged(STOPPA, { name: 'Anna', account: null }, { id: 'x', day: '2026-12-28', seed: 's', shuffles: 0 }, false);
  if (game === null) throw new Error('there is no game');
  [120, 80, 150, 50].forEach((chips, seat) => { entry(game.players, seat, 'player').chips = chips; });
  assert.deepEqual(standing(STOPPA, single, game), { own: 120, other: 150, margin: -30 });
});

test('an amount is shown with the fewest chips', () => {
  assert.deepEqual(chipsIn(67, COINS), [[25, 25], [10], [5], [1, 1]]);
  assert.deepEqual(chipsIn(0, COINS), []);
});
