import assert from 'node:assert/strict';
import test from 'node:test';
import { newGame } from '../src/cucu/deal.ts';
import { decide } from '../src/cucu/decide.ts';
import type { Play } from '../src/cucu/moves.ts';
import { perform, proceed } from '../src/cucu/play.ts';
import { CUCU } from '../src/cucu/rules.ts';
import type { Game } from '../src/cucu/state.ts';
import { tableView } from '../src/cucu/table.ts';
import { entry } from '../src/game/errors.ts';
import { cardAt, DECK } from '../src/game/neapolitan.ts';
import { shuffledAs } from '../src/game/random.ts';

const [DENARI, COPPE, SPADE, BASTONI] = [0, 1, 2, 3] as const;

function holding(...cards: readonly (number | null)[]): Game {
  const game = newGame(cards.length, true, items => shuffledAs(items, 'cucu'));
  game.players.forEach((player, seat) => {
    player.card = entry(cards, seat, 'card');
    if (player.card === null) player.lives = 0;
  });
  return game;
}

function played(game: Game, ...plays: readonly Play['type'][]): Game {
  for (const type of plays) perform(game, game.turn, { type });
  return game;
}

function livesIn({ players }: Game): number[] {
  return players.map(({ lives }) => lives);
}

test('whoever swaps takes the card of the next player, who can do the same', () => {
  const game = played(holding(cardAt(2, COPPE), cardAt(7, COPPE), cardAt(5, SPADE), cardAt(6, BASTONI)), 'trade');
  assert.deepEqual([tableView(game, 0).hand, tableView(game, 1).hand, tableView(game, 1).taken], [[cardAt(7, COPPE)], [cardAt(2, COPPE)], cardAt(7, COPPE)]);
  assert.deepEqual([decide(tableView(game, 1)).type, tableView(game, 2).players.map(({ open }) => open)], ['trade', [null, null, null, null]]);
  played(game, 'trade', 'trade', 'hold');
  assert.deepEqual([game.phase, game.result, livesIn(game)], ['shown', { lowest: [3], counts: true }, [3, 3, 3, 2]]);
});

test('a king says cucù, is shown, and its player does not play', () => {
  const game = played(holding(cardAt(1, COPPE), cardAt(10, COPPE), cardAt(5, SPADE), cardAt(6, BASTONI)), 'trade');
  assert.deepEqual([game.turn, tableView(game, 3).players[1]?.open, tableView(game, 0).hand], [2, cardAt(10, COPPE), [cardAt(1, COPPE)]]);
  const last = played(holding(cardAt(1, COPPE), cardAt(10, COPPE)), 'trade');
  assert.deepEqual([last.phase, livesIn(last)], ['shown', [2, 3]]);
});

test('the dealer draws from the stock', () => {
  const game = played(holding(cardAt(5, COPPE), cardAt(1, COPPE)), 'hold');
  game.stock.push(cardAt(9, DENARI));
  played(game, 'trade');
  assert.deepEqual([game.players[1]?.card, livesIn(game)], [cardAt(9, DENARI), [2, 3]]);
});

test('equal lowest cards all lose a life, unless nobody would be left', () => {
  const four = played(holding(cardAt(2, COPPE), cardAt(2, SPADE), cardAt(5, SPADE), cardAt(6, BASTONI)), 'hold', 'hold', 'hold', 'hold');
  assert.deepEqual(livesIn(four), [2, 2, 3, 3]);
  const last = holding(cardAt(2, COPPE), cardAt(2, SPADE));
  for (const player of last.players) player.lives = 1;
  played(last, 'hold', 'hold');
  assert.deepEqual([last.result?.counts, livesIn(last), proceed(last).phase], [false, [1, 1], 'play']);
});

test('whoever is out is skipped, by the turns, the swaps and the deal', () => {
  const game = played(holding(cardAt(3, COPPE), null, cardAt(5, SPADE), cardAt(6, BASTONI)), 'trade');
  assert.deepEqual([game.turn, tableView(game, 2).hand], [2, [cardAt(3, COPPE)]]);
  proceed(played(game, 'hold', 'hold'));
  assert.deepEqual([game.dealer, game.turn, game.players[1]?.card, CUCU.active(game, 1)], [0, 2, null, false]);
  assert.equal(new Set([...game.stock, ...game.players.flatMap(({ card }) => (card === null ? [] : [card]))]).size, DECK.length);
});

test('when only bots are left the match ends after the hand, and most lives win', () => {
  const game = played(holding(cardAt(2, COPPE), cardAt(3, SPADE), cardAt(4, SPADE), cardAt(6, BASTONI)), 'hold', 'hold', 'hold');
  assert.equal(CUCU.unattended(game), game);
  const [out, bot] = game.players;
  assert.ok(out !== undefined && bot !== undefined);
  out.lives = 1;
  bot.lives = 2;
  assert.deepEqual(CUCU.winners(proceed(CUCU.unattended(played(game, 'hold')))), []);
  const alone = played(holding(cardAt(2, COPPE), cardAt(3, SPADE), cardAt(4, SPADE)), 'hold', 'hold', 'hold');
  entry(alone.players, 1, 'player').lives = 5;
  assert.deepEqual(CUCU.winners(proceed(CUCU.unattended(alone))), [1]);
});

test('bots end every match with one player left', () => {
  for (const seats of [2, 4]) {
    for (const seed of ['uno', 'due', 'tre']) {
      let game = newGame(seats, false, cards => shuffledAs(cards, seed));
      while (game.phase !== 'over') {
        game = game.phase === 'shown' ? proceed(game) : perform(game, game.turn, decide(tableView(game, game.turn)));
        assert.ok(game.deal < 200, 'the match never ends');
      }
      assert.deepEqual([livesIn(game).filter(lives => lives > 0).length, CUCU.winners(game)], [1, livesIn(game).flatMap((lives, seat) => (lives > 0 ? [seat] : []))]);
    }
  }
});
