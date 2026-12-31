import assert from 'node:assert/strict';
import test from 'node:test';
import { shuffled } from '../src/game/random.ts';
import { advise } from '../src/burraco/advise.ts';
import { HAND, newGame, nextHand, rematch } from '../src/burraco/deal.ts';
import { decide } from '../src/burraco/decide.ts';
import type { Meld } from '../src/game/meld.ts';
import { burracoOf, extendMeld, makeMeld, wildOf } from '../src/burraco/meld.ts';
import type { Play } from '../src/burraco/moves.ts';
import { IDLE_TURNS, perform } from '../src/burraco/play.ts';
import { BURRACO_RULES } from '../src/burraco/rules.ts';
import type { Game } from '../src/burraco/state.ts';
import { tableView } from '../src/burraco/table.ts';
import { DECK } from '../src/game/french.ts';
import { collecting as parse } from '../src/worker/laying.ts';
import type { Place } from '../src/geometry.ts';
import { card, CLUBS, DIAMONDS, HEARTS, JOKER, OTHER_JOKER, repeated, SPADES, twin } from './support.ts';

const HEARTS_RUN = [3, 4, 5, 6, 7, 8, 9].map(rank => card(rank, HEARTS));
const AT: Place = { x: 0.3, y: 0.8 };
const POT = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(rank => twin(rank, SPADES));

function meld(ids: number[]): Meld {
  const made = makeMeld(ids);
  assert.ok(made);
  return made;
}

function lay(cards: number[]): Play {
  return { type: 'lay', cards, at: AT };
}

function game(hand: number[], pot: boolean, melds: Meld[]): Game {
  const stock = [3, 5, 7, 9].map(rank => twin(rank, DIAMONDS));
  return {
    players: [{ hand }, { hand: [card(4, CLUBS), card(9, CLUBS)] }],
    sides: [{ pot, score: 0 }, { pot: false, score: 0 }], alone: null,
    melds, places: melds.map(() => AT), owners: melds.map(() => 0), draft: [],
    quick: false, dealer: 1, turn: 0, phase: 'play', stock, pile: [card(12, CLUBS)], pots: pot ? [[...POT]] : [[card(1, CLUBS)], [...POT]], barred: null, idle: 0, outcome: null, ready: [],
  };
}

function after(before: Game, ...moves: Play[]): Game {
  return moves.reduce((now, move) => perform(now, now.turn, move), structuredClone(before));
}

test('eleven cards each, two pots of eleven and one card in the pile', () => {
  for (const seats of [2, 4]) {
    const dealt = newGame(seats, false, shuffled);
    assert.deepEqual(dealt.players.map(({ hand }) => hand.length), Array.from({ length: seats }, () => HAND));
    assert.deepEqual(dealt.pots.map(pot => pot.length), [HAND, HAND]);
    assert.equal(dealt.pile.length, 1);
    assert.equal(new Set([...dealt.players.flatMap(({ hand }) => hand), ...dealt.pots.flat(), ...dealt.pile, ...dealt.stock]).size, DECK.length);
  }
});

test('sets have one rank and at most one wild card', () => {
  assert.equal(makeMeld([card(8, HEARTS), twin(8, HEARTS), card(8, CLUBS)])?.kind, 'set');
  assert.equal(makeMeld([card(8, HEARTS), card(8, CLUBS), card(2, SPADES)])?.kind, 'set');
  assert.equal(makeMeld([card(8, HEARTS), JOKER, card(2, SPADES)]), null);
  assert.equal(makeMeld([card(2, HEARTS), card(2, CLUBS), card(2, SPADES)]), null);
  assert.equal(makeMeld([card(8, HEARTS), card(8, CLUBS)]), null);
});

test('a two of the suit in its place is not a wild card', () => {
  const natural = meld([card(1, HEARTS), card(2, HEARTS), card(3, HEARTS)]);
  assert.equal(wildOf(natural), null);
  const both = meld([card(1, HEARTS), card(2, HEARTS), card(3, HEARTS), twin(2, HEARTS), card(5, HEARTS)]);
  assert.equal(wildOf(both) !== null, true);
  assert.equal(both.cards.length, 5);
  assert.equal(wildOf(meld([card(2, HEARTS), card(4, HEARTS), card(5, HEARTS)])), card(2, HEARTS));
  assert.equal(makeMeld([card(2, HEARTS), JOKER, card(4, HEARTS), card(6, HEARTS)]), null);
});

test('the ace goes below the two or above the king, never both', () => {
  assert.ok(makeMeld([card(12, SPADES), card(13, SPADES), card(1, SPADES)]));
  assert.equal(makeMeld([card(13, SPADES), card(1, SPADES), card(2, SPADES), card(3, SPADES)]), null);
  const suit = Array.from({ length: 13 }, (_, index) => card(index + 1, SPADES));
  assert.equal(makeMeld([...suit, twin(1, SPADES)]), null);
  assert.equal(makeMeld([...suit, JOKER])?.cards.length, 14);
  assert.equal(makeMeld([...suit, JOKER, OTHER_JOKER]), null);
});

test('a wild card gives way to the card it stands for, and moves on', () => {
  const run = meld([card(5, HEARTS), JOKER, card(7, HEARTS)]);
  const filled = extendMeld(run, [card(6, HEARTS)]);
  assert.deepEqual(filled?.cards, [card(5, HEARTS), card(6, HEARTS), card(7, HEARTS), JOKER]);
  const low = meld([card(2, HEARTS), card(5, HEARTS), card(6, HEARTS)]);
  const cleaned = extendMeld(low, [card(4, HEARTS), card(3, HEARTS)]);
  assert.ok(cleaned);
  assert.equal(wildOf(cleaned), null);
  assert.equal(extendMeld(run, [OTHER_JOKER]), null);
});

test('seven cards make a burraco, clean without a wild card', () => {
  assert.equal(burracoOf(meld(HEARTS_RUN.slice(1))), null);
  assert.equal(burracoOf(meld(HEARTS_RUN)), 'clean');
  assert.equal(burracoOf(meld([...HEARTS_RUN.slice(1), JOKER])), 'dirty');
});

test('the whole pile is taken, and a single card cannot be thrown back at once', () => {
  const waiting: Game = { ...game([card(4, SPADES), card(9, SPADES)], false, []), phase: 'draw' };
  const one = after(waiting, { type: 'take' });
  assert.throws(() => after(one, { type: 'discard', card: card(12, CLUBS) }), /appena presa/);
  assert.equal(after(one, { type: 'discard', card: card(4, SPADES) }).turn, 1);
  const two = after({ ...waiting, pile: [card(12, CLUBS), card(5, CLUBS)] }, { type: 'take' });
  assert.equal(two.pile.length, 0);
  assert.equal(after(two, { type: 'discard', card: card(5, CLUBS) }).turn, 1);
  assert.throws(() => after(waiting, { type: 'discard', card: card(4, SPADES) }), /prima devi pescare/);
});

test('an empty hand takes the pot, and goes on playing unless it discarded', () => {
  const run = [card(5, CLUBS), card(6, CLUBS), card(7, CLUBS)];
  const flying = after(game(run, false, []), lay(run));
  assert.deepEqual([flying.turn, flying.phase, flying.players[0]?.hand.length, flying.sides[0]?.pot, flying.pots.length], [0, 'play', HAND, true, 1]);
  const walking = after(game([...run, card(2, SPADES)], false, []), lay(run), { type: 'discard', card: card(2, SPADES) });
  assert.deepEqual([walking.turn, walking.phase, walking.players[0]?.hand.length], [1, 'draw', HAND]);
});

test('groups on the table are laid with the discard, where they were left', () => {
  const run = [card(5, CLUBS), card(6, CLUBS), card(7, CLUBS)];
  const before = game([...run, card(4, SPADES), card(9, SPADES)], false, []);
  const at = { x: 0.7, y: 0.2 };
  const staged = after(before, { type: 'stage', groups: [{ key: 0, cards: run, at }], live: false });
  assert.deepEqual([staged.melds.length, staged.players[0]?.hand.length, staged.draft.length], [0, 5, 1]);
  const done = after(staged, { type: 'discard', card: card(4, SPADES) });
  assert.deepEqual([done.melds[0]?.cards, done.places, done.owners, done.draft, done.players[0]?.hand], [run, [at], [0], [], [card(9, SPADES)]]);
  const lone = after(before, { type: 'stage', groups: [{ key: 0, cards: [card(9, SPADES)], at }], live: false });
  assert.throws(() => after(lone, { type: 'discard', card: card(4, SPADES) }), /combinazione non valida/);
});

test('putting the whole hand on the table takes the pot at once', () => {
  const run = [card(5, CLUBS), card(6, CLUBS), card(7, CLUBS)];
  const stage = (live: boolean): Play => ({ type: 'stage', groups: [{ key: 0, cards: run, at: AT }], live });
  const moving = after(game(run, false, []), stage(true));
  assert.deepEqual([moving.sides[0]?.pot, moving.draft.length], [false, 1]);
  const flying = after(game(run, false, []), stage(false));
  assert.deepEqual([flying.sides[0]?.pot, flying.turn, flying.phase, flying.players[0]?.hand.length, flying.melds.length, flying.draft.length], [true, 0, 'play', HAND, 1, 0]);
  const last = after(game([...run, card(10, HEARTS)], false, [meld(HEARTS_RUN)]), stage(false), { type: 'attach', meld: 0, cards: [card(10, HEARTS)] });
  assert.deepEqual([last.sides[0]?.pot, last.melds.length], [true, 2]);
  assert.equal(after(game(run, true, []), stage(false)).draft.length, 1);
});

test('melds can be moved by anyone, but only their side adds to them', () => {
  const before = { ...game([card(10, HEARTS), card(4, SPADES)], false, [meld(HEARTS_RUN)]), owners: [1] };
  assert.throws(() => after(before, { type: 'attach', meld: 0, cards: [card(10, HEARTS)] }), /avversari/);
  const at = { x: 0.1, y: 0.1 };
  assert.deepEqual(perform(structuredClone(before), 1, { type: 'place', meld: 0, at, live: false }).places, [at]);
});

test('closing takes the pot, a burraco and a last card that is not wild', () => {
  const run = [card(5, CLUBS), card(6, CLUBS), card(7, CLUBS)];
  assert.throws(() => after(game([...run, card(9, SPADES)], true, []), lay(run)), /senza un burraco/);
  assert.throws(() => after(game([...run, JOKER], true, [meld(HEARTS_RUN)]), lay(run)), /jolly o una pinella/);
  assert.throws(() => after(game(run, true, [meld(HEARTS_RUN)]), lay(run)), /tenere una carta/);
  const closed = after(game([...run, card(9, SPADES)], true, [meld(HEARTS_RUN)]), lay(run), { type: 'discard', card: card(9, SPADES) });
  assert.equal(closed.phase, 'scored');
  assert.deepEqual(closed.outcome?.counts, [
    { cards: 60, clean: 200, dirty: 0, closing: 100, potless: 0, held: 0, shared: 0, points: 360 },
    { cards: 0, clean: 0, dirty: 0, closing: 0, potless: 100, held: 15, shared: 0, points: -115 },
  ]);
});

test('a side has one set of each rank, and its own runs only', () => {
  const eights = meld([card(8, HEARTS), card(8, CLUBS), card(8, SPADES)]);
  const more = [twin(8, HEARTS), twin(8, CLUBS), twin(8, SPADES)];
  const before = game([...more, card(4, SPADES), card(5, SPADES)], false, [eights]);
  assert.throws(() => after(before, lay(more)), /c’è già/);
  assert.equal(after(before, { type: 'attach', meld: 0, cards: more }).melds[0]?.cards.length, 6);
  assert.throws(() => after(before, { type: 'attach', meld: 1, cards: more }), /non esiste/);
});

test('the hand ends when two cards are left in the stock, or when one card goes round in circles', () => {
  const last = after({ ...game([card(4, SPADES), card(9, SPADES)], false, []), stock: [1, 3] }, { type: 'discard', card: card(4, SPADES) });
  assert.deepEqual([last.phase, last.outcome?.closer], ['scored', null]);
  let now: Game = { ...game([card(4, SPADES), card(9, SPADES)], false, []), phase: 'draw' };
  for (let turn = 0; turn < IDLE_TURNS; turn += 1) {
    assert.equal(now.outcome, null);
    const [first] = now.players[now.turn]?.hand ?? [];
    assert.ok(first !== undefined);
    now = after(now, { type: 'take' }, { type: 'discard', card: first });
  }
  assert.equal(now.phase, 'scored');
});

test('a quick game is one hand, a long one goes to 2005', () => {
  const ending = (quick: boolean, score: number): Game => {
    const before = game([card(9, SPADES)], true, [meld(HEARTS_RUN)]);
    const [first, ...others] = before.sides;
    assert.ok(first);
    return after({ ...before, quick, sides: [{ ...first, score }, ...others] }, { type: 'discard', card: card(9, SPADES) });
  };
  assert.deepEqual([ending(true, 0).phase, ending(true, 0).outcome?.winners], ['over', [0]]);
  assert.equal(ending(false, 0).phase, 'scored');
  assert.equal(ending(false, 1800).phase, 'over');
  assert.deepEqual(rematch(ending(false, 1800), shuffled).sides.map(({ score }) => score), [0, 0]);
  const next = nextHand(ending(false, 0), shuffled);
  assert.deepEqual([next.dealer, next.sides[0]?.score, nextHand(next, shuffled) === next], [0, 345, true]);
});

test('nobody sees the pots or the hands of the others', () => {
  const dealt = newGame(4, true, shuffled);
  const seen = JSON.stringify(tableView(dealt, 0));
  assert.equal(seen.includes('"hand":['), true);
  assert.equal(tableView(dealt, 0).pots, 2);
  assert.equal(tableView(dealt, null).hand, null);
  assert.deepEqual(tableView(dealt, 0).players, Array.from({ length: 4 }, () => ({ cards: HAND })));
});

test('games between bots are made of legal moves and reach an end', () => {
  for (const seats of [2, 4]) {
    let now = newGame(seats, false, shuffled);
    let moves = 0;
    while (now.phase !== 'over') {
      if (now.phase === 'scored') now = nextHand(now, shuffled);
      now = BURRACO_RULES.play(now, now.turn, decide(tableView(now, now.turn), now.turn, []));
      moves += 1;
      const cards = [...now.players.flatMap(({ hand }) => hand), ...now.pots.flat(), ...now.pile, ...now.stock, ...now.melds.flatMap(laid => laid.cards)];
      assert.equal(new Set(cards).size, DECK.length);
      assert.equal(cards.length, DECK.length);
      assert.ok(moves < 20_000);
    }
  }
});

test('a bot left with wild cards only draws, instead of swapping them with the pile', () => {
  const now: Game = { ...game([JOKER, card(2, SPADES)], true, []), phase: 'draw', pile: [OTHER_JOKER], stock: DECK.slice(0, 40).map(({ id }) => id) };
  assert.deepEqual(decide(tableView(now, 0), 0, []), { type: 'draw' });
  assert.deepEqual(decide(tableView({ ...now, players: [{ hand: [JOKER, card(9, SPADES)] }, ...now.players.slice(1)] }, 0), 0, []), { type: 'take' });
});

test('a bot lays its last card to take the pot, and keeps its wild cards off the pile and off a clean burraco', () => {
  const chosen = (hand: number[], pot: boolean, melds: Meld[]): Play => decide(tableView(game(hand, pot, melds), 0), 0, []);
  const queens = meld([card(12, SPADES), card(12, DIAMONDS), twin(12, HEARTS)]);
  assert.deepEqual(chosen([JOKER], false, [queens]), { type: 'attach', meld: 0, cards: [JOKER] });
  assert.deepEqual(chosen([JOKER, card(7, DIAMONDS)], true, [meld(HEARTS_RUN), queens]), { type: 'attach', meld: 1, cards: [JOKER] });
  assert.deepEqual(chosen([JOKER, OTHER_JOKER, card(2, SPADES)], true, [queens]).type, 'attach');
});

test('a card laid on the table is thrown on the pile in a single move', () => {
  const loose = card(9, SPADES);
  const now = after(game([loose, card(4, HEARTS), card(6, CLUBS)], false, []), { type: 'stage', groups: [{ key: 0, cards: [loose], at: AT }], live: false }, { type: 'discard', card: loose });
  assert.deepEqual([now.pile.at(-1), now.turn, now.draft, now.melds], [loose, 1, [], []]);
});

test('moves from the page are checked', () => {
  const staging = { type: 'stage', groups: [{ key: 0, cards: [1, 2, 3], at: AT }], live: false };
  assert.deepEqual(parse(staging), staging);
  assert.deepEqual(parse({ type: 'place', meld: 1, at: AT, live: true }), { type: 'place', meld: 1, at: AT, live: true });
  assert.deepEqual(parse({ type: 'attach', meld: 2, cards: [107] }), { type: 'attach', meld: 2, cards: [107] });
  for (const wrong of [{ type: 'lay', cards: [1, 2, 3], at: AT }, { type: 'attach', meld: 200, cards: [1] }, { type: 'discard' }, { type: 'swap' }]) assert.throws(() => parse(wrong), /non valido/);
});

test('the advice has nothing to add when the whole hand is on the table', () => {
  const run = HEARTS_RUN.slice(0, 3);
  const draft = [{ key: 0, cards: run, at: AT }];
  assert.equal(advise({ ...tableView(game(run, false, []), 0), draft }, 0, String).text, 'hai calato tutte le carte');
});

function three(hand: number[]): Game {
  const [clubs, spades] = [[card(4, CLUBS), card(9, CLUBS)], [card(4, SPADES), card(9, SPADES)]];
  const lonely = [...POT, ...HEARTS_RUN];
  const own = meld([card(10, DIAMONDS), card(11, DIAMONDS), card(12, DIAMONDS)]);
  return { ...game(hand, false, [own, meld(HEARTS_RUN.map(id => id + 52)), own]), players: [{ hand }, { hand: clubs }, { hand: spades }], sides: [0, 1, 2].map(() => ({ pot: false, score: 0 })), owners: [0, 1, 2], dealer: 2, pots: [[...POT], lonely] };
}

test('with three the first to run out takes the big pot and stays alone, and the other two join', () => {
  const dealt = newGame(3, false, shuffled);
  assert.deepEqual([dealt.players.length, dealt.sides.length, dealt.pots.map(pot => pot.length), dealt.stock.length, dealt.alone], [3, 3, [11, 18], 45, null]);
  const parted = after(three([card(3, CLUBS)]), { type: 'discard', card: card(3, CLUBS) });
  assert.deepEqual([parted.alone, parted.owners, parted.players[0]?.hand.length], [0, [0, 1, 1], 18]);
  assert.deepEqual(parted.sides.map(({ pot }) => pot), [true, false, false]);
  const joined = perform({ ...parted, turn: 2, phase: 'play', players: parted.players.map((player, seat) => (seat === 2 ? { hand: [card(9, SPADES)] } : player)) }, 2, { type: 'discard', card: card(9, SPADES) });
  assert.deepEqual([joined.sides.map(({ pot }) => pot), joined.players[2]?.hand.length, joined.pots.length], [[true, true, true], 11, 0]);
});

test('with three the two partners split the points of the hand', () => {
  const parted = after(three([card(3, CLUBS)]), { type: 'discard', card: card(3, CLUBS) });
  const last = perform({ ...parted, stock: [], turn: 1, phase: 'play' }, 1, { type: 'discard', card: card(4, CLUBS) });
  const [alone, one, other] = last.outcome?.counts ?? [];
  assert.ok(alone && one && other);
  assert.equal(alone.shared, 0);
  assert.deepEqual([one.points, one.points + one.shared], [other.points, one.cards + one.clean - one.potless - one.held]);
  assert.deepEqual(last.sides.map(({ score }) => score), [alone.points, one.points, one.points]);
});

test('three bots play a whole match of burraco', () => {
  for (const seed of ['one', 'two', 'three']) {
    const shuffle = repeated(seed);
    let now = newGame(3, false, shuffle);
    for (let moves = 0; now.phase !== 'over'; moves += 1) {
      assert.ok(moves < 20_000, 'the match never ends');
      now = now.phase === 'scored' ? nextHand(now, shuffle) : perform(now, now.turn, decide(tableView(now, now.turn), now.turn, []));
    }
    assert.equal(now.outcome?.winners.length, 1);
  }
});
