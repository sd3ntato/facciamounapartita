import assert from 'node:assert/strict';
import test from 'node:test';
import { newGame, nextHand } from '../src/bolognese/deal.ts';
import { burials } from '../src/tarocchino/decide.ts';
import { perform, proceed } from '../src/bolognese/play.ts';
import { BOLOGNESE } from '../src/bolognese/rules.ts';
import { pilesOf, posteIn, settle } from '../src/bolognese/score.ts';
import type { Game } from '../src/bolognese/state.ts';
import { tableView } from '../src/bolognese/table.ts';
import { entry } from '../src/game/errors.ts';
import { shufflesOf } from '../src/game/random.ts';
import { cardAt, FOOL, IDS, KING, suitOf, TRUMP } from '../src/tarocchino/cards.ts';

function start(): Game {
  return newGame(3, false, shufflesOf('bolognese'));
}

function handOf(game: Game, seat: number): number[] {
  return entry(game.players, seat, 'player').hand;
}

function cardsIn(game: Game): number[] {
  return [...game.players.flatMap(({ hand, won }) => [...hand, ...won]), ...game.stock, ...game.trick.map(({ card }) => card)].sort((one, other) => one - other);
}

function settled(game: Game, alone: number, contract: 'asking' | 'unaided', won: readonly number[][], stock: readonly number[], last: number): Game {
  Object.assign(game, { best: { seat: alone, contract }, stock: [...stock] });
  game.players.forEach((player, seat) => { Object.assign(player, { hand: [], won: entry(won, seat, 'pile'), tricks: entry(won, seat, 'pile').length === 0 ? 0 : 1 }); });
  settle(game, last);
  return game;
}

void test('eighteen cards each and eight in the middle, and all passing deals again', () => {
  const game = start();
  assert.deepEqual([game.players.map(({ hand }) => hand.length), game.stock.length, game.turn], [[18, 18, 18], 8, 0]);
  for (const seat of [0, 1, 2]) perform(game, seat, { type: 'pass' });
  assert.equal(game.phase, 'passed');
  const again = proceed(game);
  assert.deepEqual([again.phase, again.dealer, again.players.map(({ said }) => said)], ['call', game.dealer, [null, null, null]]);
});

void test('who asks takes the eight cards only when both the others agree, even who had passed', () => {
  const game = start();
  perform(game, 0, { type: 'pass' });
  perform(game, 1, { type: 'bid', contract: 'asking' });
  assert.throws(() => perform(game, 2, { type: 'bid', contract: 'asking' }), /va bene o faccio di mio/);
  assert.throws(() => perform(game, 2, { type: 'pass' }), /va bene o faccio di mio/);
  perform(game, 2, { type: 'allow' });
  assert.deepEqual([game.phase, game.turn], ['call', 0]);
  perform(game, 0, { type: 'allow' });
  assert.deepEqual([game.phase, game.turn, handOf(game, 1).length, game.players.map(({ said }) => said)], ['bury', 1, 26, ['va bene', 'asking', 'va bene']]);
  assert.throws(() => perform(game, 1, { type: 'bury', cards: handOf(game, 1).slice(0, 7) }), /devi scartare 8 carte/);
  const king = handOf(game, 1).find(id => id === cardAt(KING, 0)) ?? FOOL;
  handOf(game, 1)[0] = king;
  assert.throws(() => perform(game, 1, { type: 'bury', cards: handOf(game, 1).slice(0, 8) }), /le carte da 5 punti/);
});

void test('the buried cards are seen only by who buried them, and the next one leads', () => {
  const game = start();
  perform(game, 0, { type: 'bid', contract: 'asking' });
  perform(game, 1, { type: 'allow' });
  perform(game, 2, { type: 'allow' });
  const buried = burials(handOf(game, 0)).slice(0, 8);
  perform(game, 0, { type: 'bury', cards: buried });
  assert.deepEqual([game.phase, game.turn, handOf(game, 0).length], ['play', 1, 18]);
  assert.deepEqual([tableView(game, 0).buried, tableView(game, 1).buried, tableView(game, null).buried], [buried, [], []]);
});

void test('playing on one’s own takes the turn from who asked and leaves the eight cards covered', () => {
  const game = start();
  perform(game, 0, { type: 'bid', contract: 'asking' });
  perform(game, 1, { type: 'bid', contract: 'unaided' });
  assert.deepEqual([game.phase, game.turn, game.best, game.stock.length], ['play', 0, { seat: 1, contract: 'unaided' }, 8]);
  assert.deepEqual([0, 1, 2].map(seat => tableView(game, seat).buried), [[], [], []]);
});

void test('the points become poste as in the examples of the rules', () => {
  assert.deepEqual([0, 14, 15, 24, 25, 34, 208].map(posteIn), [0, 0, 1, 1, 2, 2, 20]);
});

void test('who plays alone wins or pays twice, and on one’s own four times', () => {
  const all = IDS.slice(8);
  const won = settled(start(), 1, 'asking', [[], all, []], IDS.slice(0, 8), 1);
  const poste = won.outcome?.poste ?? 0;
  assert.ok(poste > 0);
  assert.deepEqual(won.outcome?.changes, [-poste, 2 * poste, -poste]);
  const lost = settled(start(), 1, 'unaided', [all, [], []], IDS.slice(0, 8), 0);
  assert.deepEqual(lost.outcome?.changes, [2 * poste, -4 * poste, 2 * poste]);
  assert.equal(won.outcome.sides[1]?.gain, lost.outcome.sides[0]?.gain);
});

void test('without a trick the buried cards go to the others, and the fool too', () => {
  const rest = IDS.slice(8).filter(id => id !== FOOL);
  const game = settled(start(), 0, 'asking', [[], rest, []], IDS.slice(0, 8), 1);
  entry(game.players, 0, 'player').won = [FOOL];
  game.catcher = 1;
  assert.deepEqual(pilesOf(game, 1).map(({ length }) => length), [0, 62]);
});

void test('the fool is paid with a worthless card only when the others took its trick, whatever the piles count', () => {
  const [low, high] = [cardAt(6, 0), cardAt(KING, 0)];
  const own = [FOOL, low, high];
  const rest = IDS.filter(id => !own.includes(id));
  for (const spared of [0, 1]) {
    const game = settled(start(), 0, 'asking', [[...own, ...rest.slice(0, spared)], rest.slice(spared + 8), []], rest.slice(spared, spared + 8), 1);
    game.catcher = 0;
    assert.ok(own.every(id => pilesOf(game, 1)[0]?.includes(id)));
    game.catcher = 2;
    const [alone, together] = pilesOf(game, 1);
    assert.deepEqual([alone?.includes(FOOL), alone?.includes(low), together?.includes(low)], [true, false, true]);
  }
});

void test('who takes the trick of the fool is remembered', () => {
  const game = start();
  Object.assign(game, { phase: 'taken', best: { seat: 0, contract: 'unaided' }, trick: [{ seat: 0, card: cardAt(6, 0) }, { seat: 1, card: FOOL }, { seat: 2, card: cardAt(KING, 0) }] });
  assert.equal(proceed(game).catcher, 2);
  assert.deepEqual(entry(game.players, 1, 'player').won, [FOOL]);
});

void test('on one’s own the eight cards go with the last trick', () => {
  const [mine, theirs] = [IDS.slice(8, 34), IDS.slice(34)];
  const game = settled(start(), 2, 'unaided', [theirs, [], mine], IDS.slice(0, 8), 2);
  assert.ok(IDS.slice(0, 8).every(id => pilesOf(game, 2)[0]?.includes(id)));
  assert.ok(IDS.slice(0, 8).every(id => pilesOf(game, 0)[1]?.includes(id)));
});

void test('bots play three whole hands, keep every card, and who played alone deals next', () => {
  const shuffle = shufflesOf('whole');
  let game = BOLOGNESE.begin(3, false, shuffle);
  let hands = 0;
  while (!BOLOGNESE.over(game)) {
    const turn = BOLOGNESE.turn(game);
    if (BOLOGNESE.rest(game) !== null) game = BOLOGNESE.proceed(game);
    else if (turn === null) {
      const alone = game.best?.seat;
      game = nextHand(game, shuffle);
      hands += 1;
      assert.equal(game.dealer, alone);
    } else game = BOLOGNESE.play(game, turn, BOLOGNESE.decide(BOLOGNESE.table(game, turn), turn, []));
    assert.deepEqual(cardsIn(game), IDS);
  }
  assert.deepEqual([hands, BOLOGNESE.scores(game).reduce((total, score) => total + score, 0)], [2, 0]);
});

void test('trumps are buried only when nothing else is left', () => {
  for (const seed of ['a', 'b', 'c', 'd']) {
    const ordered = burials(shufflesOf(seed)(IDS).slice(0, 26)).map(id => suitOf(id) === TRUMP);
    assert.deepEqual(ordered, [...ordered].sort((one, other) => Number(one) - Number(other)));
  }
});
