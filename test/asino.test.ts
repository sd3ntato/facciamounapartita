import assert from 'node:assert/strict';
import test from 'node:test';
import { BLACK_MAN, DECKS, rankOf } from '../src/asino/cards.ts';
import { decide } from '../src/asino/decide.ts';
import { newGame } from '../src/asino/deal.ts';
import { pairsIn, perform, proceed } from '../src/asino/play.ts';
import { ASINO, UOMO_NERO } from '../src/asino/rules.ts';
import type { Game } from '../src/asino/state.ts';
import { tableView } from '../src/asino/table.ts';
import { entry } from '../src/game/errors.ts';
import { card, SUITS } from '../src/game/french.ts';
import { shuffledAs, shufflesOf } from '../src/game/random.ts';

function sorted(game: Game): Game {
  return proceed(game);
}

function sizes({ players }: Game): number[] {
  return players.map(({ hand }) => hand.length);
}

void test('the decks have one card that cannot pair', () => {
  assert.deepEqual(card(BLACK_MAN), { id: BLACK_MAN, kind: 'plain', rank: 11, suit: SUITS[0] });
  assert.equal(DECKS['uomo-nero'].length, 49);
  assert.equal(pairsIn('uomo-nero', DECKS['uomo-nero'].map(({ id }) => id)).length, 24);
  const game = newGame('asino', 3, false, shufflesOf('asino'));
  assert.equal(sizes(game).reduce((sum, size) => sum + size, 0), 39);
  assert.ok(game.removed !== null);
});

void test('every game ends with one loser who holds the odd card', () => {
  for (const [rules, name] of [[ASINO, 'asino'], [UOMO_NERO, 'uomo-nero']] as const) for (const seats of [2, 3, 4]) {
    let game = rules.begin(seats, false, shufflesOf(`${name} ${String(seats)}`));
    for (let step = 0; game.phase !== 'over'; step += 1) {
      assert.ok(step < 2000, 'the game never ends');
      const turn = rules.turn(game);
      game = turn === null ? rules.proceed(game) : rules.play(game, turn, rules.decide(rules.table(game, turn), turn, []));
    }
    const { outcome, players, removed } = game;
    assert.ok(outcome !== null);
    assert.equal(outcome.winners.length, seats - 1);
    const [odd, ...others] = entry(players, outcome.loser, 'player').hand;
    assert.ok(odd !== undefined && others.length === 0);
    if (name === 'uomo-nero') assert.equal(odd, BLACK_MAN);
    else assert.equal(rankOf(name, odd), rankOf(name, removed ?? -1));
  }
});

void test('a card is drawn only from who plays before, and nobody is told which', () => {
  const game = sorted(newGame('uomo-nero', 3, false, cards => shuffledAs(cards, 'turno')));
  const { turn } = game;
  const source = (turn + 2) % 3;
  assert.equal(tableView(game, turn).source, source);
  assert.throws(() => perform(game, source, { type: 'pull', at: 0 }), /non è il tuo turno/);
  assert.throws(() => perform(game, turn, { type: 'pull', at: 40 }), /non c’è più/);
  assert.equal('removed' in tableView(game, turn) && tableView(game, turn).removed, null);
  const before = sizes(game);
  perform(game, turn, decide(tableView(game, turn)));
  assert.equal(entry(sizes(game), source, 'size'), entry(before, source, 'size') - 1);
});

void test('only who is offering cards can push one up', () => {
  const game = sorted(newGame('asino', 2, false, shufflesOf('mostra')));
  const source = 1 - game.turn;
  const [first] = entry(game.players, source, 'player').hand;
  assert.ok(first !== undefined);
  assert.throws(() => perform(game, game.turn, { type: 'nudge', card: first }), /nessuno sta pescando da te/);
  perform(game, source, { type: 'nudge', card: first });
  assert.equal(tableView(game, game.turn).nudged, 0);
  perform(game, source, { type: 'nudge', card: first });
  assert.equal(tableView(game, game.turn).nudged, null);
});

void test('the same table makes the bot pull the same card, so the daily is the same for everyone', () => {
  const table = tableView(sorted(newGame('asino', 3, false, shufflesOf('asino'))), 0);
  assert.deepEqual(decide(structuredClone(table)), decide(table));
});
