import assert from 'node:assert/strict';
import test from 'node:test';
import { type Shuffle, shuffled } from '../src/game/random.ts';
import { DECK } from '../src/game/neapolitan.ts';
import { decide } from '../src/briscola/decide.ts';
import { newGame, rematch } from '../src/briscola/deal.ts';
import { collect, holder, perform } from '../src/briscola/play.ts';
import { BRISCOLA } from '../src/briscola/rules.ts';
import { outcome } from '../src/briscola/score.ts';
import type { Game } from '../src/briscola/state.ts';
import { tableView } from '../src/briscola/table.ts';
import { botTurn } from '../src/game/bots.ts';
import { apply, sit } from '../src/game/command.ts';
import { cover } from '../src/game/covering.ts';
import { allied } from '../src/game/pairing.ts';
import type { Room } from '../src/game/room.ts';
import { entry } from '../src/game/errors.ts';
import { repeated } from './support.ts';

const [DENARI, COPPE, SPADE] = [0, 1, 2];

function card(rank: number, suit: number): number {
  return suit * 10 + rank - 1;
}

function game(hands: number[][], stock: number[], trump: number): Game {
  return { players: hands.map(hand => ({ hand, won: [] })), dealer: hands.length - 1, turn: 0, phase: 'play', stock, trump, trick: [], ready: [] };
}

function room(names: string[]): Room<Game> {
  const made: Room<Game> = { size: 4, quick: false, daily: null, cup: null, past: 0, seats: [], game: null, recording: null, hands: [] };
  for (const name of names) sit(made, null, { type: 'join', name, session: null }, null, () => true);
  return made;
}

function finished(points: number[][]): Game {
  return { ...game(points.map(() => []), [], 0), phase: 'over', players: points.map(won => ({ hand: [], won })) };
}

type Chooser = (current: Game, seat: number) => number;

const bot: Chooser = (current, seat) => decide(tableView(current, seat), seat).card;
const careless = (mixed: Shuffle): Chooser => (current, seat) => entry(mixed(entry(current.players, seat, 'player').hand), 0, 'card');

function playedOut(start: Game, choosers: readonly Chooser[]): Game {
  let current = start;
  while (current.phase !== 'over') {
    if (current.phase === 'taken') current = collect(current);
    else current = perform(current, current.turn, { type: 'throw', card: entry(choosers, current.turn, 'chooser')(current, current.turn) });
  }
  return current;
}

test('every card is dealt once, three each, with the trump last in the stock', () => {
  for (const [seats, cards] of [[2, 40], [3, 39], [4, 40]] as const) {
    const start = newGame(seats, shuffled);
    const all = [...start.stock, ...start.players.flatMap(({ hand }) => hand)];
    assert.deepEqual([new Set(all).size, all.length], [cards, cards]);
    assert.deepEqual(start.players.map(({ hand }) => hand.length), Array.from({ length: seats }, () => 3));
    assert.equal(start.stock[0], start.trump);
    assert.equal(all.includes(card(2, COPPE)), seats !== 3);
  }
});

test('the deck is worth 120 points and the last to draw gets the trump card', () => {
  for (const seats of [2, 3, 4]) {
    const start = newGame(seats, shuffled);
    const { trump } = start;
    let current = start;
    while (current.phase !== 'over') {
      if (current.phase === 'taken') {
        const drawing = current.stock.length > 0;
        current = collect(current);
        const last = entry(current.players, (current.turn + seats - 1) % seats, 'player');
        if (drawing && current.stock.length === 0) assert.ok(last.hand.includes(trump));
      } else current = perform(current, current.turn, { type: 'throw', card: bot(current, current.turn) });
    }
    const result = outcome(current);
    assert.ok(result);
    assert.equal(result.points.reduce((total, own, seat) => total + (seats === 4 && seat > 1 ? 0 : own), 0), 120);
    assert.equal(current.players.reduce((total, { won }) => total + won.length, 0), seats === 3 ? 39 : DECK.length);
  }
});

test('the highest trump takes, otherwise the highest card of the suit led', () => {
  const taker = (...cards: number[]): number | undefined => holder(cards.map((id, seat) => ({ seat, card: id })), card(4, SPADE))?.seat;
  assert.equal(taker(card(10, COPPE), card(2, SPADE)), 1);
  assert.equal(taker(card(10, COPPE), card(1, DENARI)), 0);
  assert.equal(taker(card(10, COPPE), card(3, COPPE)), 1);
  assert.equal(taker(card(3, COPPE), card(1, COPPE)), 1);
  assert.equal(taker(card(4, COPPE), card(7, COPPE), card(8, COPPE)), 2);
  assert.equal(taker(card(2, SPADE), card(1, COPPE), card(5, SPADE), card(3, SPADE)), 3);
});

test('a card is played only in turn and from the own hand, and a full trick waits to be collected', () => {
  const start = game([[card(1, COPPE)], [card(3, COPPE)]], [], card(4, SPADE));
  assert.throws(() => perform(structuredClone(start), 1, { type: 'throw', card: card(3, COPPE) }), /non è il tuo turno/);
  assert.throws(() => perform(structuredClone(start), 0, { type: 'throw', card: card(3, COPPE) }), /non è nella tua mano/);
  perform(start, 0, { type: 'throw', card: card(1, COPPE) });
  perform(start, 1, { type: 'throw', card: card(3, COPPE) });
  assert.deepEqual([start.phase, tableView(start, null).taker], ['taken', 0]);
  assert.throws(() => perform(start, 0, { type: 'throw', card: card(1, COPPE) }), /non è il tuo turno/);
  assert.deepEqual([collect(start).phase, start.players.map(({ won }) => won.length)], ['over', [2, 0]]);
});

test('who takes draws first and leads the next trick', () => {
  const start = game([[card(2, COPPE)], [card(4, COPPE)]], [card(4, SPADE), card(5, SPADE), card(6, SPADE), card(7, SPADE)], card(4, SPADE));
  perform(start, 0, { type: 'throw', card: card(2, COPPE) });
  perform(start, 1, { type: 'throw', card: card(4, COPPE) });
  collect(start);
  assert.deepEqual([start.turn, start.players.map(({ hand }) => hand)], [1, [[card(6, SPADE)], [card(7, SPADE)]]]);
});

test('more than 60 points win, 60 each is a draw, and partners add theirs up', () => {
  const tens = [card(3, 0), card(3, 1), card(3, 2), card(3, 3)];
  assert.deepEqual(outcome(finished([[card(1, 0), ...tens], [card(1, 1)]])), { points: [51, 11], winners: [0] });
  assert.deepEqual(outcome(finished([[card(1, 0)], [card(1, 1)]]))?.winners, []);
  assert.deepEqual(outcome(finished([[card(1, 0)], [card(1, 1)], [card(3, 0)]]))?.winners, []);
  assert.deepEqual(outcome(finished([[card(8, 0)], [card(1, 1)], [card(1, 2)], []])), { points: [13, 11, 13, 11], winners: [0, 2] });
  assert.deepEqual([allied(0, 2, 4), allied(0, 1, 4), allied(0, 2, 3)], [true, false, false]);
});

test('the view hides the other hands and what is in the stock', () => {
  const start = newGame(2, shuffled);
  const seen = tableView(start, 0);
  assert.deepEqual([seen.hand?.length, seen.stock, tableView(start, null).hand], [3, 34, null]);
  const hidden = [...entry(start.players, 1, 'player').hand, ...start.stock.slice(1)];
  const shown = [...seen.hand ?? [], seen.trump];
  assert.equal(hidden.some(id => shown.includes(id)), false);
  assert.deepEqual(Object.keys(seen).sort(), ['game', 'hand', 'outcome', 'phase', 'players', 'ready', 'stock', 'taker', 'trick', 'trump', 'turn']);
});

test('the bot beats who plays at random, alone and in pairs', () => {
  const [deal, random] = [repeated('deal'), careless(repeated('careless'))];
  for (const [choosers, seats] of [[[bot, random], 2], [[bot, random, bot, random], 4]] as const) {
    const games = 400;
    const won = Array.from({ length: games }, () => outcome(playedOut(newGame(seats, deal), choosers))?.winners.includes(0) === true).filter(Boolean).length;
    assert.ok(won > games * 0.65, `${String(won)} of ${String(games)} in ${String(seats)}`);
  }
});

test('the bot takes a good card cheaply and gives points to its partner', () => {
  const trump = card(4, SPADE);
  const second = { ...game([[], [card(2, SPADE), card(1, SPADE), card(5, COPPE)]], [trump, 0, 1], trump), turn: 1, trick: [{ seat: 0, card: card(3, DENARI) }] };
  assert.equal(bot(second, 1), card(2, SPADE));
  const poor = { ...second, trick: [{ seat: 0, card: card(4, DENARI) }] };
  assert.equal(bot(poor, 1), card(5, COPPE));
  const last = { ...game([[], [], [], [card(3, COPPE), card(5, COPPE)]], [], trump), turn: 3, trick: [{ seat: 0, card: card(4, DENARI) }, { seat: 1, card: card(1, DENARI) }, { seat: 2, card: card(5, DENARI) }] };
  assert.equal(bot(last, 3), card(3, COPPE));
  const leading = game([[card(1, SPADE), card(10, SPADE), card(9, SPADE)], [0, 1, 2]], [trump, 3, 4], trump);
  assert.equal(bot(leading, 0), card(9, SPADE));
});

test('a rematch starts at once from the next player, or from the lobby when someone left', () => {
  const table = room(['Anna', 'Bea']);
  apply(BRISCOLA, table, 0, { type: 'start' }, () => true);
  assert.equal(table.game?.turn, 0);
  apply(BRISCOLA, table, 0, { type: 'next' }, () => true);
  table.game = finished([[1], [2]]);
  apply(BRISCOLA, table, 0, { type: 'next' }, () => true);
  assert.deepEqual([table.game.phase, table.game.ready], ['over', [0]]);
  apply(BRISCOLA, table, 1, { type: 'next' }, () => true);
  assert.deepEqual([table.game.phase, table.game.dealer, table.game.turn], ['play', 0, 1]);
  apply(BRISCOLA, table, 0, { type: 'next' }, () => true);
  perform(table.game, 1, { type: 'throw', card: bot(table.game, 1) });
  assert.throws(() => { apply(BRISCOLA, table, 0, { type: 'next' }, () => true); }, /non è ancora finita/);
  table.game = finished([[1], [2]]);
  apply(BRISCOLA, table, 0, { type: 'next' }, seat => seat === 0);
  assert.deepEqual([table.game, table.seats.map(({ name }) => name)], [null, ['Anna']]);
  assert.equal(rematch({ ...finished([[1], [2], [3]]), dealer: 1 }, shuffled).turn, 0);
});

test('a rematch waits for the people at the table, not for bots or who left', () => {
  const table = room(['Anna', 'Bea', 'Ciro']);
  apply(BRISCOLA, table, 0, { type: 'bot', level: 'easy' }, () => true);
  table.game = finished([[1], [2], [3], [4]]);
  apply(BRISCOLA, table, 0, { type: 'next' }, seat => seat < 2);
  assert.equal(table.game.phase, 'over');
  apply(BRISCOLA, table, 1, { type: 'next' }, seat => seat < 2);
  assert.deepEqual([table.game, table.seats.length], [null, 3]);
});

test('partners are chosen in the lobby by moving a seat, once there are four', () => {
  const table = room(['Anna', 'Bea', 'Ciro']);
  assert.throws(() => { apply(BRISCOLA, table, 0, { type: 'partner', name: 'Bea' }, () => true); }, /in quattro/);
  sit(table, null, { type: 'join', name: 'Dina', session: null }, null, () => true);
  apply(BRISCOLA, table, 0, { type: 'partner', name: 'Bea' }, () => true);
  assert.deepEqual(table.seats.map(({ name }) => name), ['Anna', 'Ciro', 'Bea', 'Dina']);
  apply(BRISCOLA, table, 3, { type: 'partner', name: 'Anna' }, () => true);
  assert.deepEqual(table.seats.map(({ name }) => name), ['Ciro', 'Anna', 'Bea', 'Dina']);
  assert.throws(() => { apply(BRISCOLA, table, 0, { type: 'partner', name: 'Ciro' }, () => true); }, /non è al tavolo/);
  apply(BRISCOLA, table, 0, { type: 'start' }, () => true);
  assert.throws(() => { apply(BRISCOLA, table, 0, { type: 'partner', name: 'Dina' }, () => true); }, /già iniziata/);
});

test('a bot plays for who left, and the wins of a pair are counted but not for a covered seat', () => {
  const table = room(['Anna', 'Bea', 'Ciro', 'Dina']);
  table.seats = table.seats.map((seat, index) => ({ ...seat, account: `google-${String(index)}` }));
  apply(BRISCOLA, table, 0, { type: 'start' }, () => true);
  cover(BRISCOLA, table, 1, seat => seat !== 0);
  assert.equal(botTurn(BRISCOLA, table), 0);
  const after = { ...structuredClone(table), game: finished([[card(1, 0)], [], [card(3, 0)], []]) };
  assert.deepEqual(BRISCOLA.tally(table, after), [0, 1, 2, 3].map(seat => ({ account: `google-${String(seat)}`, played: 1, won: seat === 2 ? 1 : 0, closed: 0 })));
  assert.deepEqual(BRISCOLA.tally(after, after), []);
});
