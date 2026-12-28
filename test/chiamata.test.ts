import assert from 'node:assert/strict';
import test from 'node:test';
import { CHIAMATA } from '../src/chiamata/rules.ts';
import { cardAt } from '../src/chiamata/calling.ts';
import { decide } from '../src/chiamata/decide.ts';
import type { Play } from '../src/chiamata/moves.ts';
import { stakeOf } from '../src/chiamata/score.ts';
import type { Game } from '../src/chiamata/state.ts';
import { bondIn, partnerFor } from '../src/chiamata/siding.ts';
import { tableView } from '../src/chiamata/table.ts';
import { entry } from '../src/game/errors.ts';
import { DECK, type Suit } from '../src/game/neapolitan.ts';
import type { Shuffle } from '../src/game/random.ts';
import { CHIAMATA_KIND } from '../src/worker/chiamata.ts';
import { repeated } from './support.ts';

const SEATS = [0, 1, 2, 3, 4];

type Chooser = (game: Game, seat: number) => Play;

const bot: Chooser = (game, seat) => decide(tableView(game, seat), seat);

function careless(mixed: Shuffle): Chooser {
  return (game, seat) => (game.phase === 'play' ? { type: 'throw', card: entry(mixed(entry(game.players, seat, 'player').hand), 0, 'card') } : bot(game, seat));
}

function dealt(seed: string): Game {
  return CHIAMATA.begin(5, true, repeated(seed));
}

function played(start: Game, chooserOf: (game: Game, seat: number) => Chooser): Game {
  let game = start;
  while (!CHIAMATA.over(game) && game.phase !== 'scored') game = CHIAMATA.turn(game) === null ? CHIAMATA.proceed(game) : CHIAMATA.play(game, game.turn, chooserOf(game, game.turn)(game, game.turn));
  return game;
}

function named(seed: string, rank: number, suit: Suit): Game {
  const game = [1, 2, 3, 4].reduce((current, seat) => CHIAMATA.play(current, seat, { type: 'pass' }), CHIAMATA.play(dealt(seed), 0, { type: 'call', rank }));
  return CHIAMATA.play(game, 0, { type: 'name', suit });
}

test('all forty cards are dealt, eight each, and the first after the dealer speaks', () => {
  const game = dealt('deal');
  assert.deepEqual(game.players.map(({ hand }) => hand.length), SEATS.map(() => 8));
  assert.equal(new Set(game.players.flatMap(({ hand }) => hand)).size, 40);
  assert.deepEqual([game.dealer, CHIAMATA.turn(game), game.phase], [4, 0, 'call']);
});

test('every call is lower than the last, and the two opens the points', () => {
  let game = CHIAMATA.play(dealt('ladder'), 0, { type: 'call', rank: 3 });
  assert.throws(() => CHIAMATA.play(game, 1, { type: 'call', rank: 1 }), /più bassa/);
  assert.throws(() => CHIAMATA.play(game, 1, { type: 'raise', by: 1 }), /dopo il due/);
  assert.throws(() => CHIAMATA.play(game, 2, { type: 'pass' }), /non è il tuo turno/);
  assert.throws(() => CHIAMATA.play(game, 1, { type: 'throw', card: 0 }), /prima si chiama/);
  game = CHIAMATA.play(game, 1, { type: 'call', rank: 2 });
  assert.throws(() => CHIAMATA.play(game, 2, { type: 'call', rank: 2 }), /più bassa/);
  game = CHIAMATA.play(game, 2, { type: 'raise', by: 5 });
  assert.deepEqual(game.best, { seat: 2, rank: 2, points: 66 });
  for (const seat of [3, 4, 0]) game = CHIAMATA.play(game, seat, { type: 'pass' });
  assert.equal(CHIAMATA.turn(game), 1);
  game = CHIAMATA.play(game, 1, { type: 'pass' });
  assert.deepEqual([game.phase, CHIAMATA.turn(game)], ['name', 2]);
});

test('nobody can promise more than all the points', () => {
  let game = CHIAMATA.play(dealt('ceiling'), 0, { type: 'call', rank: 2 });
  for (let seat = 1; game.phase === 'call' && (game.best?.points ?? 0) < 111; seat += 1) game = CHIAMATA.play(game, seat % 5, { type: 'raise', by: 10 });
  assert.equal(game.best?.points, 111);
  assert.throws(() => CHIAMATA.play(game, game.turn, { type: 'raise', by: 10 }), /120/);
  for (let step = 0; step < 9; step += 1) game = CHIAMATA.play(game, game.turn, { type: 'raise', by: 1 });
  assert.deepEqual([game.best?.points, game.phase, game.turn], [120, 'name', game.best?.seat]);
});

test('when everybody passes the same dealer deals other cards', () => {
  const start = dealt('nobody');
  const before = start.players.map(({ hand }) => [...hand]);
  const game = SEATS.reduce((current, seat) => CHIAMATA.play(current, seat, { type: 'pass' }), start);
  assert.deepEqual([game.phase, CHIAMATA.turn(game)], ['passed', null]);
  assert.notEqual(CHIAMATA.rest(game), null);
  const again = CHIAMATA.proceed(game);
  assert.deepEqual([again.phase, again.dealer, again.round, again.turn], ['call', 4, 1, 0]);
  assert.notDeepEqual(again.players.map(({ hand }) => hand), before);
  assert.equal(new Set(again.players.flatMap(({ hand }) => hand)).size, 40);
});

test('nobody can see who the partner is until the called card is played', () => {
  let game = named('secret', 1, 0);
  const { partner } = game;
  assert.ok(partner !== null && game.players[partner]?.hand.includes(cardAt(1, 0)));
  while (game.players[partner]?.hand.includes(cardAt(1, 0)) === true) {
    for (const seat of [...SEATS, null]) {
      const view = tableView(game, seat);
      assert.equal(view.partner, null);
      assert.equal(partnerFor(view, seat), seat === partner ? partner : null);
      assert.deepEqual(view.players.map(player => Object.keys(player)), SEATS.map(() => ['cards', 'tricks', 'offer', 'passed', 'score']));
    }
    const { turn } = game;
    const hand = entry(game.players, turn, 'player').hand;
    game = CHIAMATA.turn(game) === null ? CHIAMATA.proceed(game) : CHIAMATA.play(game, turn, { type: 'throw', card: entry(hand, 0, 'card') });
  }
  for (const seat of [...SEATS, null]) assert.equal(tableView(game, seat).partner, partner);
});

test('the sides follow what each seat knows', () => {
  const game = named('sides', 1, 0);
  const caller = 0;
  const partner = entry([game.partner ?? -1], 0, 'partner');
  const others = SEATS.filter(seat => seat !== caller && seat !== partner);
  const [first = -1, second = -1] = others;
  assert.equal(bondIn(tableView(game, partner), partner)(partner, caller, 5), true);
  assert.equal(bondIn(tableView(game, caller), caller)(caller, partner, 5), partner === caller);
  assert.equal(bondIn(tableView(game, first), first)(first, second, 5), true);
  assert.equal(bondIn(tableView(game, first), first)(first, partner, 5), true);
  assert.equal(bondIn(tableView(game, first), first)(first, caller, 5), false);
});

function settledWith(caller: number, partner: number, points: number, wins: (id: number) => number): Game {
  const cards = DECK.map(({ id }) => id);
  const game: Game = {
    players: SEATS.map(seat => ({ hand: [], won: cards.filter(id => id >= 5 && wins(id) === seat), offer: null, passed: seat !== caller, score: 0 })),
    quick: true, round: 1, dealer: 4, turn: 4, phase: 'taken', best: { seat: caller, rank: 2, points }, called: cardAt(2, 0), partner,
    trick: [1, 2, 3, 4, 0].map((id, step) => ({ seat: (step + 1) % 5, card: id })), outcome: null, ready: [],
  };
  return CHIAMATA.proceed(game);
}

test('the caller wins two, the partner one, and the others pay one each', () => {
  const won = settledWith(0, 1, 61, id => (id < 25 ? 0 : id < 30 ? 1 : 2));
  assert.deepEqual([won.outcome?.made, won.outcome?.points, won.outcome?.changes, won.outcome?.winners], [true, 90, [2, 1, -1, -1, -1], [0, 1]]);
  const lost = settledWith(3, 4, 61, id => (id < 35 ? 0 : 3));
  assert.deepEqual([lost.outcome?.made, lost.outcome?.changes, lost.outcome?.winners], [false, [1, 1, 1, -2, -1], [0, 1, 2]]);
});

test('alone it is worth four, a promise above seventy more, a clean sweep twice', () => {
  assert.deepEqual([61, 70, 71, 80, 81, 90, 91, 100, 101, 120].map(stakeOf), [1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
  assert.deepEqual(settledWith(0, 0, 61, id => (id < 35 ? 0 : 1)).outcome?.changes, [4, -1, -1, -1, -1]);
  assert.deepEqual(settledWith(0, 1, 75, id => (id < 35 ? 0 : 2)).outcome?.changes, [4, 2, -2, -2, -2]);
  const sweep = settledWith(0, 1, 61, () => 0).outcome;
  assert.deepEqual([sweep?.swept, sweep?.changes], [true, [4, 2, -2, -2, -2]]);
  assert.deepEqual(settledWith(3, 4, 61, () => 0).outcome?.changes, [2, 2, 2, -4, -2]);
});

test('a round is five hands, one deal each, and the points always add up to nothing', () => {
  const shuffle = repeated('round');
  let game = CHIAMATA.begin(5, false, shuffle);
  const dealers = [game.dealer];
  for (;;) {
    game = played(game, () => careless(shuffle));
    assert.equal(CHIAMATA.scores(game).reduce((total, score) => total + score, 0), 0);
    if (CHIAMATA.over(game)) break;
    game = CHIAMATA.next(game, shuffle);
    dealers.push(game.dealer);
  }
  assert.deepEqual(dealers, [4, 0, 1, 2, 3]);
  const scores = CHIAMATA.scores(game);
  assert.deepEqual(CHIAMATA.winners(game), SEATS.filter(seat => scores[seat] === Math.max(...scores)));
});

test('bots call hands they can win and beat careless rivals', () => {
  const games = Array.from({ length: 16 }, (_, round) => played(dealt(`bots ${String(round)}`), () => bot));
  const made = games.filter(({ outcome }) => outcome?.made).length;
  assert.ok(made >= 8 && made < 16, `${String(made)} calls made`);
  const calling = (game: Game, seat: number): boolean => seat === game.best?.seat || seat === game.partner;
  const points = (careful: boolean): number => Array.from({ length: 16 }, (_, round) => {
    const poor = careless(repeated(`poor ${String(round)}`));
    return played(dealt(`bots ${String(round)}`), (game, seat) => (calling(game, seat) === careful ? bot : poor)).outcome?.points ?? 0;
  }).reduce((total, own) => total + own, 0);
  assert.ok(points(true) > points(false) + 160, `${String(points(true))} against ${String(points(false))}`);
});

test('the worker takes only the plays of this game', () => {
  const { parse } = CHIAMATA_KIND;
  assert.deepEqual(parse({ type: 'call', rank: 10, seat: 3 }), { type: 'call', rank: 10 });
  assert.deepEqual(parse({ type: 'name', suit: 2 }), { type: 'name', suit: 2 });
  assert.deepEqual(parse({ type: 'raise', by: 5 }), { type: 'raise', by: 5 });
  for (const body of [{ type: 'call', rank: 0 }, { type: 'call', rank: 11 }, { type: 'raise', by: 2 }, { type: 'name', suit: 4 }, { type: 'name', suit: '1' }, { type: 'throw', card: 40 }, { type: 'stay' }]) assert.throws(() => parse(body), /non valido/);
});

test('a bot holding every lower card of its suit calls one of its own and plays alone', () => {
  const game = CHIAMATA.play(dealt('alone'), 0, { type: 'call', rank: 4 });
  const strong = [1, 3, 10, 9, 8, 7, 6, 2].map(rank => cardAt(rank, 0));
  assert.deepEqual(decide({ ...tableView(game, 1), hand: strong }, 1), { type: 'call', rank: 2 });
});
