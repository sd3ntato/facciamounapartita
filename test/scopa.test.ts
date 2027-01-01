import assert from 'node:assert/strict';
import test from 'node:test';
import { type Shuffle, shuffled } from '../src/game/random.ts';
import { botTurn } from '../src/game/bots.ts';
import { apply, sit } from '../src/game/command.ts';
import { cover } from '../src/game/covering.ts';
import { entry } from '../src/game/errors.ts';
import { DECK } from '../src/game/neapolitan.ts';
import { allied, sidesOf } from '../src/game/pairing.ts';
import type { Room } from '../src/game/room.ts';
import { dealable, newGame, nextHand, rematch } from '../src/scopa/deal.ts';
import { decide } from '../src/scopa/decide.ts';
import type { Play } from '../src/scopa/moves.ts';
import { perform, proceed } from '../src/scopa/play.ts';
import { SCOPA } from '../src/scopa/rules.ts';
import { countsOf, settle } from '../src/scopa/score.ts';
import type { Game, Player } from '../src/scopa/state.ts';
import { tableView } from '../src/scopa/table.ts';
import { takes } from '../src/scopa/taking.ts';
import { parse } from '../src/worker/scopa.ts';
import { repeated } from './support.ts';

const [DENARI, COPPE, SPADE, BASTONI] = [0, 1, 2, 3];

function card(rank: number, suit: number): number {
  return suit * 10 + rank - 1;
}

function player(hand: number[], won: number[] = [], score = 0): Player {
  return { hand, won, swept: [], bonus: 0, shown: false, score };
}

function game(players: Player[], lying: number[], stock: number[]): Game {
  return { players, quick: false, dealer: players.length - 1, turn: 0, phase: 'play', stock, lying, matta: [], call: null, take: null, last: null, outcome: null, ready: [] };
}

function lay(current: Game, seat: number, id: number, take: number[]): Game {
  return perform(current, seat, { type: 'lay', card: id, take }, 'scopa');
}

type Chooser = (current: Game) => Play;

const bot: Chooser = current => decide(tableView(current, current.turn, 'scopa'));
const careless = (mixed: Shuffle): Chooser => current => {
  const hand = entry(current.players, current.turn, 'player').hand;
  const id = entry(mixed(hand), 0, 'card');
  const options = takes(current, id, 'scopa');
  return { type: 'lay', card: id, take: mixed(options)[0] ?? [] };
};

function playedOut(start: Game, choosers: readonly Chooser[]): Game {
  let current = start;
  while (current.phase === 'play' || current.phase === 'taken') {
    current = current.phase === 'taken' ? proceed(current, 'scopa') : perform(current, current.turn, entry(choosers, current.turn, 'chooser')(current), 'scopa');
  }
  return current;
}

test('three cards each and four on the table, never with three kings among them', () => {
  for (const seats of [2, 3, 4]) {
    const start = newGame(seats, false, shuffled, 'scopa');
    assert.deepEqual([start.lying.length, start.stock.length, start.turn], [4, 36 - 3 * seats, 0]);
    assert.equal(new Set([...start.lying, ...start.stock, ...start.players.flatMap(({ hand }) => hand)]).size, 40);
  }
  assert.equal(dealable([card(10, 0), card(10, 1), card(10, 2), card(1, 0)], 'scopa'), false);
  assert.equal(dealable([card(10, 0), card(10, 1), card(9, 2), card(1, 0)], 'scopa'), true);
});

test('a card takes one of its rank, otherwise every sum that matches', () => {
  const lying = [card(1, COPPE), card(3, COPPE), card(4, COPPE), card(5, COPPE), card(7, COPPE)];
  const ranks = (id: number): number[][] => takes({ lying, matta: [] }, id, 'scopa').map(option => option.map(taken => taken % 10 + 1));
  assert.deepEqual(ranks(card(3, SPADE)), [[3]]);
  assert.deepEqual(ranks(card(5, SPADE)), [[5]]);
  assert.deepEqual(ranks(card(9, SPADE)), [[1, 3, 5], [4, 5]]);
  assert.deepEqual(ranks(card(6, SPADE)), [[1, 5]]);
  assert.deepEqual(ranks(card(8, SPADE)), [[1, 3, 4], [1, 7], [3, 5]]);
  assert.deepEqual(ranks(card(2, SPADE)), []);
  assert.deepEqual(takes({ lying: [card(7, COPPE), card(7, DENARI)], matta: [] }, card(7, SPADE), 'scopa'), [[card(7, COPPE)], [card(7, DENARI)]]);
});

test('taking is compulsory with the card played, and only what adds up can be taken', () => {
  const start = game([player([card(5, SPADE), card(2, SPADE)]), player([card(1, SPADE)])], [card(5, COPPE), card(4, COPPE), card(1, COPPE)], []);
  assert.throws(() => lay(structuredClone(start), 0, card(5, SPADE), []), /devi prendere/);
  assert.throws(() => lay(structuredClone(start), 0, card(5, SPADE), [card(4, COPPE), card(1, COPPE)]), /non puoi prendere/);
  assert.throws(() => lay(structuredClone(start), 0, card(2, SPADE), [card(1, COPPE)]), /non puoi prendere/);
  assert.throws(() => lay(structuredClone(start), 0, card(5, SPADE), [card(5, COPPE), card(5, COPPE)]), /non puoi prendere/);
  assert.throws(() => lay(structuredClone(start), 1, card(1, SPADE), [card(1, COPPE)]), /non è il tuo turno/);
  assert.throws(() => lay(structuredClone(start), 0, card(1, SPADE), [card(1, COPPE)]), /non è nella tua mano/);
  const taken = lay(start, 0, card(5, SPADE), [card(5, COPPE)]);
  assert.deepEqual([taken.phase, taken.take, taken.lying.length], ['taken', { seat: 0, cards: [card(5, COPPE), card(5, SPADE)], sweep: null }, 4]);
  assert.throws(() => lay(taken, 0, card(2, SPADE), []), /non è il tuo turno/);
  proceed(taken, 'scopa');
  assert.deepEqual([taken.phase, taken.turn, taken.lying, taken.players[0]?.won], ['play', 1, [card(4, COPPE), card(1, COPPE)], [card(5, COPPE), card(5, SPADE)]]);
});

test('clearing the table is a sweep, but not with the last card of the hand', () => {
  const open = game([player([card(5, SPADE), card(2, SPADE)]), player([card(1, SPADE)])], [card(4, COPPE), card(1, COPPE)], []);
  lay(open, 0, card(5, SPADE), [card(4, COPPE), card(1, COPPE)]);
  assert.equal(open.take?.sweep, card(5, SPADE));
  proceed(open, 'scopa');
  assert.deepEqual([open.players[0]?.swept, open.lying], [[card(5, SPADE)], []]);
  const last = game([player([card(5, SPADE)]), player([])], [card(5, COPPE)], []);
  lay(last, 0, card(5, SPADE), [card(5, COPPE)]);
  assert.equal(last.take?.sweep, null);
  assert.equal(proceed(last, 'scopa').phase, 'scored');
});

test('new cards are dealt when the hands are empty, and the last to take gets what is left', () => {
  const again = game([player([card(2, SPADE)]), player([])], [card(9, COPPE)], [card(1, 0), card(2, 0), card(3, 0), card(4, 0), card(5, 0), card(6, 0)]);
  lay(again, 0, card(2, SPADE), []);
  assert.deepEqual([again.phase, again.turn, again.stock.length, again.players.map(({ hand }) => hand.length)], ['play', 1, 0, [3, 3]]);
  const ending = { ...game([player([card(2, SPADE)]), player([])], [card(9, COPPE)], []), last: 1 };
  lay(ending, 0, card(2, SPADE), []);
  assert.deepEqual(ending.take, { seat: 1, cards: [card(9, COPPE), card(2, SPADE)], sweep: null });
  proceed(ending, 'scopa');
  assert.deepEqual([ending.phase, ending.players[1]?.won.length], ['scored', 2]);
});

test('points go to cards, coins, settebello, primiera and sweeps, and nobody gets a tied one', () => {
  const sevens = [card(7, DENARI), card(7, COPPE), card(7, SPADE), card(7, BASTONI)];
  const rich = { ...player([], sevens), swept: [card(7, COPPE)] };
  const [first, second] = countsOf([rich, player([], [card(1, DENARI), card(6, COPPE), card(6, SPADE), card(6, BASTONI)])], 'scopa');
  assert.deepEqual(first, { cards: 4, coins: 1, settebello: true, primiera: 84, sweeps: 1, small: 0, great: 0, points: 3 });
  assert.deepEqual(second, { cards: 4, coins: 1, settebello: false, primiera: 70, sweeps: 0, small: 0, great: 0, points: 0 });
  const lame = countsOf([player([], [card(2, DENARI), card(2, COPPE), card(2, SPADE), card(2, BASTONI)]), player([], [card(7, COPPE), card(7, SPADE), card(7, BASTONI)])], 'scopa');
  assert.deepEqual(lame.map(({ primiera, points }) => [primiera, points]), [[48, 3], [null, 0]]);
  const pairs = countsOf([player([], [sevens[0] ?? 0]), player([], [1]), player([], [2, 3]), player([], [])], 'scopa');
  assert.deepEqual(pairs.map(({ cards, points }) => [cards, points]), [[3, 3], [1, 0], [3, 3], [1, 0]]);
});

test('eleven points win only alone ahead, otherwise another hand is played', () => {
  const ended = (scores: number[]): Game => {
    const done = game(scores.map(score => player([], [], score)), [], []);
    settle(done, 'scopa');
    return done;
  };
  assert.deepEqual([ended([11, 9]).phase, ended([11, 9]).outcome?.winners], ['over', [0]]);
  assert.deepEqual([ended([12, 12]).phase, ended([10, 3]).phase, ended([11, 12, 12]).phase], ['scored', 'scored', 'scored']);
  assert.deepEqual(ended([11, 9, 11, 9]).outcome?.winners, [0, 2]);
  const next = nextHand(ended([10, 3]), shuffled, 'scopa');
  assert.deepEqual([next.players.map(({ score }) => score), next.dealer, next.turn], [[10, 3], 0, 1]);
  assert.deepEqual(nextHand(structuredClone(next), shuffled, 'scopa'), next);
  const begun = newGame(2, false, shuffled, 'scopa');
  assert.throws(() => nextHand(perform(begun, 0, bot(begun), 'scopa'), shuffled, 'scopa'), /non è ancora finita/);
  assert.deepEqual(rematch(ended([11, 9]), shuffled, 'scopa').players.map(({ score }) => score), [0, 0]);
});

test('a whole hand gives out every card and at least the points nobody can share', () => {
  for (const seats of [2, 3, 4]) {
    for (let round = 0; round < 50; round += 1) {
      const done = playedOut(newGame(seats, false, shuffled, 'scopa'), Array.from({ length: seats }, () => bot));
      assert.equal(done.players.reduce((total, { won }) => total + won.length, 0), DECK.length);
      const counts = sidesOf(seats, allied).map(([seat]) => entry(done.outcome?.counts ?? [], seat ?? -1, 'count'));
      assert.equal(counts.filter(({ settebello }) => settebello).length, 1);
      assert.equal(counts.reduce((total, { coins }) => total + coins, 0), 10);
    }
  }
});

test('the bot scores more than who plays at random, alone and in pairs', () => {
  const [deal, random] = [repeated('deal'), careless(repeated('careless'))];
  for (const [choosers, seats] of [[[bot, random], 2], [[bot, random, bot, random], 4]] as const) {
    let ahead = 0;
    for (let round = 0; round < 300; round += 1) {
      const { players } = playedOut(newGame(seats, false, deal, 'scopa'), choosers);
      ahead += (players[0]?.score ?? 0) - (players[1]?.score ?? 0);
    }
    assert.ok(ahead > 300, `${String(ahead)} points in 300 hands of ${String(seats)}`);
  }
});

test('the bot takes the settebello and does not leave an easy sweep', () => {
  const rich = game([player([card(7, COPPE), card(1, COPPE)]), player([1, 2])], [card(7, DENARI), card(10, SPADE), card(10, COPPE), card(1, SPADE)], []);
  assert.deepEqual(bot(rich), { type: 'lay', card: card(7, COPPE), take: [card(7, DENARI)] });
  const bare = game([player([card(10, COPPE), card(2, COPPE)]), player([11, 12, 13])], [card(3, SPADE)], [20, 21, 22, 23, 24, 25]);
  assert.equal(bot(bare).card, card(10, COPPE));
  const held = game([player([card(7, DENARI), card(1, SPADE)]), player([11, 12, 13])], [card(8, SPADE)], [20, 21, 22, 23, 24, 25]);
  assert.equal(bot(held).card, card(1, SPADE));
});

test('the view hides the other hands, the stock and what was taken', () => {
  const start = newGame(2, false, shuffled, 'scopa');
  const seen = tableView(start, 0, 'scopa');
  assert.deepEqual([seen.hand?.length, seen.stock, tableView(start, null, 'scopa').hand], [3, 30, null]);
  assert.deepEqual(Object.keys(seen).sort(), ['call', 'dealer', 'game', 'hand', 'lying', 'matta', 'outcome', 'phase', 'players', 'quick', 'ready', 'stock', 'take', 'turn']);
  assert.deepEqual(Object.keys(seen.players[1] ?? {}).sort(), ['bonus', 'cards', 'score', 'shown', 'swept', 'won']);
});

test('a move is read only when it is whole', () => {
  assert.deepEqual(parse({ type: 'lay', card: 3, take: [1, 2] }), { type: 'lay', card: 3, take: [1, 2] });
  for (const body of [{ type: 'throw', card: 3, take: [] }, { type: 'lay', card: 40, take: [] }, { type: 'lay', card: 3 }, { type: 'lay', card: 3, take: [-1] }]) assert.throws(() => parse(body));
});

test('a room plays hand after hand, a bot covers who left and the wins are counted once', () => {
  const room: Room<Game> = { size: 4, quick: false, daily: null, cup: null, past: 0, seats: [], game: null, recording: null, hands: [] };
  for (const name of ['Anna', 'Bea']) sit(room, null, { type: 'join', name, session: null }, null, () => true);
  room.seats = room.seats.map((seat, index) => ({ ...seat, account: `google-${String(index)}` }));
  apply(SCOPA, room, 0, { type: 'start' }, () => true);
  cover(SCOPA, room, 1, seat => seat !== 0);
  assert.equal(botTurn(SCOPA, room), 0);
  const scored = { ...structuredClone(room), game: playedOut(newGame(2, false, shuffled, 'scopa'), [bot, bot]) };
  assert.deepEqual([scored.game.phase, SCOPA.tally(room, scored)], ['scored', []]);
  apply(SCOPA, scored, 0, { type: 'next' }, () => true);
  assert.deepEqual([scored.game.phase, scored.game.turn], ['play', 1]);
  const won = game([player([], [], 2), player([], [], 11)], [], []);
  settle(won, 'scopa');
  const after = { ...room, game: won };
  assert.deepEqual(SCOPA.tally(room, after), [0, 1].map(seat => ({ account: `google-${String(seat)}`, played: 1, won: seat, closed: 0 })));
  assert.deepEqual(SCOPA.tally(after, after), []);
});
