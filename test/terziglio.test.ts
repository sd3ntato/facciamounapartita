import assert from 'node:assert/strict';
import test from 'node:test';
import { entry } from '../src/game/errors.ts';
import { cardAt, DECK } from '../src/game/neapolitan.ts';
import { shufflesOf } from '../src/game/random.ts';
import { newGame } from '../src/terziglio/deal.ts';
import type { Play } from '../src/terziglio/moves.ts';
import { perform, proceed } from '../src/terziglio/play.ts';
import { TERZIGLIO } from '../src/terziglio/rules.ts';
import type { Game } from '../src/terziglio/state.ts';
import { tableView } from '../src/terziglio/table.ts';

function start(): Game {
  return newGame(3, false, shufflesOf('terziglio'));
}

function handOf(game: Game, seat: number): number[] {
  return entry(game.players, seat, 'player').hand;
}

function cardsIn(game: Game): number[] {
  return [...game.players.flatMap(({ hand, won }) => [...hand, ...won]), ...game.stock, ...game.trick.map(({ card }) => card)].sort((a, b) => a - b);
}

void test('each one speaks once, always higher, and all passing deals again', () => {
  const game = start();
  perform(game, 0, { type: 'bid', contract: 'solo' });
  assert.throws(() => perform(game, 1, { type: 'bid', contract: 'chiamo' }), /devi dire di più/);
  perform(game, 1, { type: 'pass' });
  perform(game, 2, { type: 'pass' });
  assert.deepEqual([game.phase, game.best], ['monte', { seat: 0, contract: 'solo' }]);
  const empty = start();
  for (const seat of [0, 1, 2]) perform(empty, seat, { type: 'pass' });
  assert.deepEqual([empty.phase, proceed(empty).phase], ['passed', 'call']);
});

void test('solissimo ends the talking, leaves the monte covered and leads', () => {
  const game = start();
  perform(game, 0, { type: 'pass' });
  perform(game, 1, { type: 'bid', contract: 'solissimo' });
  assert.deepEqual([game.phase, game.turn, game.monte, tableView(game, 1).monte], ['play', 1, [], []]);
});

void test('chiamo swaps a card with who has it, then the monte is turned and four are buried', () => {
  const game = start();
  perform(game, 0, { type: 'bid', contract: 'chiamo' });
  perform(game, 1, { type: 'pass' });
  perform(game, 2, { type: 'pass' });
  const [wanted, given] = [entry(handOf(game, 2), 0, 'card'), entry(handOf(game, 0), 0, 'card')];
  assert.throws(() => perform(game, 0, { type: 'ask', card: given }), /ce l’hai già/);
  perform(game, 0, { type: 'ask', card: wanted });
  assert.deepEqual([game.phase, handOf(game, 0).length, handOf(game, 2).length], ['repay', 13, 11]);
  assert.throws(() => perform(game, 0, { type: 'repay', card: wanted }), /non puoi ridare/);
  perform(game, 0, { type: 'repay', card: given });
  assert.ok(handOf(game, 2).includes(given));
  assert.equal(tableView(game, 1).monte.length, 4);
  proceed(game);
  assert.equal(handOf(game, 0).length, 16);
  assert.throws(() => perform(game, 0, { type: 'bury', cards: [given, given, given, given] }), /devi scartarne 4/);
  perform(game, 0, { type: 'bury', cards: handOf(game, 0).slice(0, 4) });
  assert.deepEqual([game.phase, game.turn, game.players.map(({ hand }) => hand.length)], ['play', 0, [12, 12, 12]]);
});

void test('a card asked that lies in the monte is not swapped', () => {
  const game = start();
  perform(game, 0, { type: 'bid', contract: 'chiamo' });
  perform(game, 1, { type: 'pass' });
  perform(game, 2, { type: 'pass' });
  perform(game, 0, { type: 'ask', card: entry(game.stock, 0, 'card') });
  assert.deepEqual([game.phase, game.asked?.holder], ['monte', null]);
});

void test('six points are needed, the buried cards go with the last trick, a sweep doubles', () => {
  const game = start();
  Object.assign(game, { phase: 'taken', best: { seat: 1, contract: 'solo' }, stock: [cardAt(1, 0), cardAt(4, 0), cardAt(5, 0), cardAt(6, 0)], trick: [{ seat: 1, card: cardAt(3, 1) }, { seat: 2, card: cardAt(1, 1) }, { seat: 0, card: cardAt(4, 1) }] });
  for (const player of game.players) player.hand = [];
  entry(game.players, 1, 'player').won = [cardAt(1, 2), cardAt(1, 3), cardAt(4, 2)];
  entry(game.players, 0, 'player').won = [cardAt(3, 0), cardAt(5, 1), cardAt(6, 1)];
  const { outcome } = proceed(game);
  assert.deepEqual([outcome?.thirds, outcome?.made, outcome?.swept, outcome?.changes], [16, false, false, [2, -4, 2]]);
  const sweep = start();
  Object.assign(sweep, { phase: 'taken', best: { seat: 0, contract: 'solissimo' }, stock: DECK.slice(0, 4).map(({ id }) => id), trick: [{ seat: 0, card: 30 }, { seat: 1, card: 31 }, { seat: 2, card: 32 }] });
  for (const player of sweep.players) player.hand = [];
  const { outcome: swept } = proceed(sweep);
  assert.equal(swept?.swept, true);
  assert.equal(Math.abs(swept.changes[0] ?? 0), 16);
});

void test('hands between bots keep every card, follow suit and share the points to zero', () => {
  for (let round = 0; round < 12; round += 1) {
    let game = TERZIGLIO.begin(3, true, shufflesOf(`mano ${String(round)}`));
    const seen: Play['type'][] = [];
    for (let step = 0; game.phase !== 'over'; step += 1) {
      assert.ok(step < 400, 'the hand never ends');
      const turn = TERZIGLIO.turn(game);
      if (turn === null) game = TERZIGLIO.proceed(game);
      else {
        const play = TERZIGLIO.decide(TERZIGLIO.table(game, turn), turn, []);
        seen.push(play.type);
        game = TERZIGLIO.play(game, turn, play);
      }
      assert.equal(new Set(cardsIn(game)).size, DECK.length);
    }
    assert.equal(game.players.reduce((sum, { score }) => sum + score, 0), 0);
    assert.ok(seen.includes('bid'));
  }
});
