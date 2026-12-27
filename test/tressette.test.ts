import assert from 'node:assert/strict';
import test from 'node:test';
import { type Shuffle, shuffled } from '../src/game/random.ts';
import { described, newCalls } from '../src/client/tressette/calling.ts';
import { shownDraws } from '../src/client/tressette/draws.ts';
import { written } from '../src/client/tressette/written.ts';
import { botTurn } from '../src/game/bots.ts';
import { apply, sit } from '../src/game/command.ts';
import { cover } from '../src/game/covering.ts';
import { entry } from '../src/game/errors.ts';
import type { Suit } from '../src/game/neapolitan.ts';
import type { Room } from '../src/game/room.ts';
import { callsIn, callsWith } from '../src/tressette/calls.ts';
import { playable, thirdsIn } from '../src/tressette/cards.ts';
import { newGame, nextHand, rematch } from '../src/tressette/deal.ts';
import { decide } from '../src/tressette/decide.ts';
import { collect, holder, ledIn, perform } from '../src/tressette/play.ts';
import { TRESSETTE } from '../src/tressette/rules.ts';
import { settle } from '../src/tressette/score.ts';
import type { Game } from '../src/tressette/state.ts';
import { tableView } from '../src/tressette/table.ts';
import { repeated } from './support.ts';

const [DENARI, COPPE, SPADE, BASTONI] = [0, 1, 2, 3] as const;

function card(rank: number, suit: Suit): number {
  return suit * 10 + rank - 1;
}

function game(hands: number[][], stock: number[], quick: boolean): Game {
  return { players: hands.map(hand => ({ hand, won: [], called: 0, score: 0 })), quick, dealer: hands.length - 1, turn: 0, phase: 'play', stock, trick: [], drawn: [], calls: [], outcome: null, ready: [] };
}

function toss(current: Game, seat: number, id: number): Game {
  return perform(current, seat, { type: 'throw', card: id }, 'tressette');
}

type Chooser = (current: Game, seat: number) => number;

const bot: Chooser = (current, seat) => decide(tableView(current, seat, 'tressette'), seat).card;
const careless = (mixed: Shuffle): Chooser => (current, seat) => {
  const options = playable(entry(current.players, seat, 'player').hand, ledIn(current.trick));
  return entry(mixed(options), 0, 'card');
};

function playedOut(start: Game, choosers: readonly Chooser[]): Game {
  let current = start;
  while (current.phase === 'play' || current.phase === 'taken') {
    current = current.phase === 'taken' ? collect(current, 'tressette') : toss(current, current.turn, entry(choosers, current.turn, 'chooser')(current, current.turn));
  }
  return current;
}

test('ten cards each, half the deck left for two, and never three players', () => {
  for (const [seats, left] of [[2, 20], [4, 0]] as const) {
    const start = newGame(seats, false, shuffled);
    assert.deepEqual([start.stock.length, start.players.map(({ hand }) => hand.length)], [left, Array.from({ length: seats }, () => 10)]);
    assert.equal(new Set([...start.stock, ...start.players.flatMap(({ hand }) => hand)]).size, 40);
  }
  assert.throws(() => newGame(3, false, shuffled), /in due o in quattro/);
});

test('the highest card of the suit led takes: three, two, ace, then the figures', () => {
  const taker = (...cards: number[]): number | undefined => holder(cards.map((id, seat) => ({ seat, card: id })))?.seat;
  assert.equal(taker(card(1, COPPE), card(2, COPPE), card(3, COPPE)), 2);
  assert.equal(taker(card(10, COPPE), card(1, COPPE)), 1);
  assert.equal(taker(card(4, COPPE), card(3, SPADE)), 0);
  assert.equal(taker(card(7, COPPE), card(8, COPPE), card(9, COPPE), card(10, COPPE)), 3);
});

test('the suit led must be followed, and who has none plays anything', () => {
  const start = game([[card(4, COPPE), card(5, COPPE)], [card(6, COPPE), card(3, SPADE)]], [], true);
  toss(start, 0, card(4, COPPE));
  assert.throws(() => toss(structuredClone(start), 1, card(3, SPADE)), /devi rispondere a coppe/);
  assert.throws(() => toss(structuredClone(start), 1, card(7, COPPE)), /non è nella tua mano/);
  assert.throws(() => toss(structuredClone(start), 0, card(5, COPPE)), /non è il tuo turno/);
  toss(start, 1, card(6, COPPE));
  collect(start, 'tressette');
  toss(start, 1, card(3, SPADE));
  toss(start, 0, card(5, COPPE));
  assert.equal(tableView(start, 0, 'tressette').taker, 1);
});

test('three or four alike and ace, two and three of a suit are called, also with a shared card', () => {
  const aces = [card(1, DENARI), card(1, COPPE), card(1, BASTONI)];
  assert.deepEqual(callsIn(aces), [{ kind: 'alike', rank: 1, missing: SPADE, points: 3 }]);
  assert.deepEqual(callsIn([...aces, card(1, SPADE)]), [{ kind: 'alike', rank: 1, missing: null, points: 4 }]);
  assert.deepEqual(callsIn([...aces, card(2, COPPE), card(3, COPPE)]).map(({ points }) => points), [3, 3]);
  assert.deepEqual(callsIn([card(10, DENARI), card(10, COPPE), card(10, SPADE)]), []);
  assert.deepEqual(callsWith([...aces, card(2, COPPE), card(3, COPPE)], card(3, COPPE)), [{ kind: 'napoletana', suit: COPPE, points: 3 }]);
  assert.deepEqual(callsWith([...aces, card(5, COPPE)], card(5, COPPE)), []);
});

test('calls count for the whole pair at the first card, and only then', () => {
  const start = game([[card(1, COPPE), card(2, COPPE), card(3, COPPE)], [card(4, COPPE), card(1, SPADE), card(2, SPADE)], [card(5, COPPE), card(6, SPADE), card(7, SPADE)], [card(6, COPPE), card(4, SPADE), card(5, SPADE)]], [], false);
  toss(start, 0, card(3, COPPE));
  assert.deepEqual([start.calls.map(({ seat }) => seat), start.players.map(({ called, score }) => [called, score])], [[0], [[3, 3], [0, 0], [3, 3], [0, 0]]]);
  for (const [seat, id] of [[1, card(4, COPPE)], [2, card(5, COPPE)], [3, card(6, COPPE)]] as const) toss(start, seat, id);
  collect(start, 'tressette');
  toss(start, 0, card(2, COPPE));
  assert.deepEqual([start.calls, start.players[0]?.called], [[], 3]);
});

test('with two players both draw after a trick, the taker first, and a drawn card can complete a call', () => {
  const start = game([[card(3, COPPE), card(1, SPADE), card(2, SPADE)], [card(4, COPPE), card(5, COPPE), card(6, COPPE)]], [card(7, DENARI), card(3, SPADE)], true);
  toss(start, 0, card(3, COPPE));
  toss(start, 1, card(4, COPPE));
  collect(start, 'tressette');
  assert.deepEqual(start.drawn, [{ seat: 0, card: card(3, SPADE) }, { seat: 1, card: card(7, DENARI) }]);
  assert.deepEqual([start.calls, start.players.map(({ called }) => called)], [[{ seat: 0, call: { kind: 'napoletana', suit: SPADE, points: 3 } }], [3, 0]]);
});

test('a call is told once in words, and the card another player drew stays shown until it is played', () => {
  const start = game([[card(3, COPPE), card(1, SPADE), card(2, SPADE)], [card(4, COPPE), card(5, COPPE), card(6, COPPE)]], [card(7, DENARI), card(3, SPADE)], true);
  toss(start, 0, card(3, COPPE));
  toss(start, 1, card(4, COPPE));
  const before = structuredClone(tableView(start, 1, 'tressette'));
  collect(start, 'tressette');
  const after = structuredClone(tableView(start, 1, 'tressette'));
  assert.deepEqual([newCalls(before, after).map(({ call }) => described(call)), newCalls(after, after), newCalls(null, after)], [['napoletana a spade'], [], []]);
  assert.deepEqual(callsIn([card(3, DENARI), card(3, COPPE), card(3, SPADE)]).map(described), ['tre tre senza bastoni']);
  assert.deepEqual([shownDraws(after, 1), shownDraws(after, 0)], [[{ seat: 0, card: card(3, SPADE) }], [{ seat: 1, card: card(7, DENARI) }]]);
  toss(start, 0, card(3, SPADE));
  assert.deepEqual(shownDraws(tableView(start, 1, 'tressette'), 1), []);
});

test('thirds are dropped, the last trick is a point and the winner needs 21 alone ahead', () => {
  assert.equal(thirdsIn([card(1, 0), card(3, 0), card(10, 0), card(7, 0)]), 5);
  assert.deepEqual([0, 1, 5, 6].map(written), ['0', '⅓', '1 ⅔', '2']);
  const ended = (scores: number[], quick: boolean): Game => {
    const done = game(scores.map(() => []), [], quick);
    done.players.forEach((player, seat) => { player.score = entry(scores, seat, 'score'); });
    entry(done.players, 0, 'player').won = [card(1, 0), card(3, 0), card(10, 0)];
    settle(done, 1, 'tressette');
    return done;
  };
  const played = ended([0, 0], false);
  assert.deepEqual([played.phase, played.outcome?.counts], ['scored', [{ thirds: 5, last: false, called: 0, points: 1 }, { thirds: 0, last: true, called: 0, points: 1 }]]);
  assert.deepEqual([ended([20, 5], false).outcome?.winners, ended([20, 20], false).phase, ended([20, 22], false).outcome?.winners], [[0], 'scored', [1]]);
  assert.deepEqual([ended([0, 0], true).phase, ended([0, 0], true).outcome?.winners], ['over', []]);
  const again = nextHand(played, shuffled);
  assert.deepEqual([again.players.map(({ score, called }) => [score, called]), again.turn], [[[1, 0], [1, 0]], 1]);
  assert.deepEqual(nextHand(structuredClone(again), shuffled), again);
  assert.deepEqual(rematch(played, shuffled).players.map(({ score }) => score), [0, 0]);
});

test('every hand gives eleven points besides the calls', () => {
  for (const seats of [2, 4]) for (let round = 0; round < 100; round += 1) {
    const counts = playedOut(newGame(seats, true, shuffled), Array.from({ length: seats }, () => bot)).outcome?.counts ?? [];
    assert.equal(counts.slice(0, 2).reduce((total, { points, called }) => total + points - called, 0), 11);
  }
});

test('the bot scores more than who plays at random, alone and in pairs', () => {
  const [deal, random] = [repeated('deal'), careless(repeated('careless'))];
  for (const choosers of [[bot, random], [bot, random, bot, random]]) {
    let ahead = 0;
    for (let round = 0; round < 300; round += 1) {
      const [own, other] = playedOut(newGame(choosers.length, true, deal), choosers).outcome?.counts ?? [];
      ahead += (own?.points ?? 0) - (own?.called ?? 0) - (other?.points ?? 0) + (other?.called ?? 0);
    }
    assert.ok(ahead > 450, `${String(ahead)} points in 300 hands of ${String(choosers.length)}`);
  }
});

test('the view hides the other hands and the stock, and shows what everybody saw', () => {
  const start = newGame(2, false, shuffled);
  const seen = tableView(start, 0, 'tressette');
  assert.deepEqual([seen.hand?.length, seen.stock, tableView(start, null, 'tressette').hand], [10, 20, null]);
  assert.deepEqual(Object.keys(seen).sort(), ['calls', 'drawn', 'game', 'gone', 'hand', 'outcome', 'phase', 'players', 'quick', 'ready', 'stock', 'taker', 'trick', 'turn']);
  assert.deepEqual(Object.keys(seen.players[1] ?? {}).sort(), ['called', 'cards', 'score', 'tricks']);
});

test('a room plays hand after hand, a bot covers who left and the wins are counted once', () => {
  const room: Room<Game> = { size: 2, quick: false, daily: null, cup: null, past: 0, seats: [], game: null, recording: null };
  for (const name of ['Anna', 'Bea']) sit(room, null, { type: 'join', name, session: null }, null, () => true);
  room.seats = room.seats.map((seat, index) => ({ ...seat, account: `google-${String(index)}` }));
  apply(TRESSETTE, room, 0, { type: 'start' }, () => true);
  cover(TRESSETTE, room, 1, seat => seat !== 0);
  assert.equal(botTurn(TRESSETTE, room), 0);
  const scored = { ...structuredClone(room), game: playedOut(newGame(2, false, repeated('una mano')), [bot, bot]) };
  assert.deepEqual([scored.game.phase, TRESSETTE.tally(room, scored)], ['scored', []]);
  apply(TRESSETTE, scored, 0, { type: 'next' }, () => true);
  assert.deepEqual([scored.game.phase, scored.game.turn], ['play', 1]);
  const won = game([[], []], [], false);
  entry(won.players, 1, 'player').score = 21;
  settle(won, 1, 'tressette');
  assert.deepEqual(TRESSETTE.tally(room, { ...room, game: won }).map(({ won: wins }) => wins), [0, 1]);
});
