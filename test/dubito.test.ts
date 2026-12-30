import assert from 'node:assert/strict';
import test from 'node:test';
import { rankOf } from '../src/dubito/cards.ts';
import { newGame } from '../src/dubito/deal.ts';
import { decide } from '../src/dubito/decide.ts';
import { perform, proceed } from '../src/dubito/play.ts';
import { DUBITO } from '../src/dubito/rules.ts';
import type { Game } from '../src/dubito/state.ts';
import { tableView } from '../src/dubito/table.ts';
import { entry } from '../src/game/errors.ts';
import { idOf, type Suit } from '../src/game/french.ts';
import { shuffledAs } from '../src/game/random.ts';

function held(...ranks: readonly number[]): number[] {
  return ranks.map((rank, at) => idOf({ rank, suit: (at % 4) as Suit }));
}

function holding(...hands: readonly (readonly number[])[]): Game {
  const game = newGame(4, false, cards => shuffledAs(cards, 'dubito'));
  game.players.forEach((player, seat) => { player.hand = [...entry(hands, seat, 'hand')]; });
  return game;
}

function counts({ players }: Game): number[] {
  return players.map(({ hand }) => hand.length);
}

test('the whole deck is dealt, and the ranks are called in order', () => {
  const game = newGame(4, false, cards => shuffledAs(cards, 'inizio'));
  assert.deepEqual([counts(game), game.rank, game.turn], [[13, 13, 13, 13], 1, 0]);
  for (let turn = 0; turn < 13; turn += 1) perform(game, game.turn, { type: 'claim', cards: [entry(entry(game.players, game.turn, 'player').hand, 0, 'card')] });
  assert.deepEqual([game.rank, game.turn, game.pile.length], [1, 1, 12]);
});

test('claimed cards are told to nobody until somebody doubts', () => {
  const game = holding(held(1, 1, 9), held(5, 6), held(7, 8), held(9, 10));
  const [one, two] = entry(game.players, 0, 'player').hand;
  assert.ok(one !== undefined && two !== undefined);
  assert.throws(() => perform(game, 0, { type: 'claim', cards: [one, one] }), /non hai queste carte/);
  assert.throws(() => perform(game, 0, { type: 'claim', cards: [] }), /da 1 a 4/);
  perform(game, 0, { type: 'claim', cards: [one, two] });
  assert.deepEqual(tableView(game, 1).claim, { seat: 0, rank: 1, count: 2, cards: null });
  assert.throws(() => perform(game, 0, { type: 'doubt', rank: 1 }), /niente da dubitare/);
  perform(game, 3, { type: 'doubt', rank: 1 });
  assert.deepEqual([tableView(game, 1).claim?.cards, game.doubt], [[one, two], { seat: 3, honest: true }]);
  proceed(game);
  assert.deepEqual([counts(game), game.turn, game.rank, game.claim, game.pile], [[1, 2, 2, 4], 1, 2, null, []]);
});

test('a doubt that arrives after the next claim is refused', () => {
  const game = holding(held(1, 1, 9), held(5, 6), held(7, 8), held(9, 10));
  perform(game, 0, { type: 'claim', cards: held(1) });
  perform(game, 1, { type: 'claim', cards: held(5) });
  assert.throws(() => perform(game, 3, { type: 'doubt', rank: 1 }), /troppo tardi/);
  assert.equal(game.phase, 'play');
});

test('a single false card costs the whole pile, to whoever laid it', () => {
  const game = holding(held(1, 4), held(2, 5, 6), held(7, 8), held(9, 10));
  perform(game, 0, { type: 'claim', cards: held(1) });
  perform(game, 1, { type: 'claim', cards: entry(game.players, 1, 'player').hand.slice(0, 2) });
  perform(game, 2, { type: 'doubt', rank: 2 });
  proceed(game);
  assert.deepEqual([counts(game), game.turn, game.rank], [[1, 4, 2, 2], 2, 3]);
});

test('the last cards are always shown, and win only when they are true', () => {
  const won = holding(held(1), held(5, 6), held(7, 8), held(9, 10));
  perform(won, 0, { type: 'claim', cards: held(1) });
  assert.deepEqual([won.phase, won.doubt], ['shown', { seat: null, honest: true }]);
  proceed(won);
  assert.deepEqual([won.phase, DUBITO.winners(won)], ['over', [0]]);
  const caught = holding(held(3), held(5, 6), held(7, 8), held(9, 10));
  proceed(perform(caught, 0, { type: 'claim', cards: held(3) }));
  assert.deepEqual([caught.phase, counts(caught), caught.turn], ['play', [1, 2, 2, 2], 1]);
});

test('a bot doubts what it knows to be false, and lays what it is asked for when it can', () => {
  const game = holding(held(3, 4, 5), held(2, 1, 1, 1, 2), held(7, 8), held(9, 10));
  perform(game, 0, { type: 'claim', cards: held(3, 4, 5).slice(0, 2) });
  assert.deepEqual(decide(tableView(game, 1)), { type: 'doubt', rank: 1 });
  const free = holding(held(1, 1, 5), held(5, 6), held(7, 8), held(9, 10));
  const play = decide(tableView(free, 0));
  assert.deepEqual(play.type === 'claim' ? play.cards.map(rankOf) : [], [1, 1]);
});

test('bots end every match, and no card is ever lost', () => {
  for (const seed of ['uno', 'due', 'tre', 'quattro', 'cinque']) {
    const game = newGame(4, false, cards => shuffledAs(cards, seed));
    let plays = 0;
    while (game.phase !== 'over') {
      if (game.phase === 'shown') proceed(game);
      else perform(game, game.turn, decide(tableView(game, game.turn)));
      assert.equal(counts(game).reduce((sum, count) => sum + count, 0) + game.pile.length + (game.claim?.cards.length ?? 0), 52);
      plays += 1;
      assert.ok(plays < 3000, 'the match never ends');
    }
  }
});
