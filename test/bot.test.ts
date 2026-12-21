import assert from 'node:assert/strict';
import test from 'node:test';
import { decide } from '../src/bot/decide.ts';
import { apply } from '../src/game/command.ts';
import type { Meld } from '../src/game/meld.ts';
import type { Game } from '../src/game/state.ts';
import { view } from '../src/game/view.ts';
import type { Move } from '../src/protocol.ts';
import type { TableView } from '../src/views.ts';
import { card, CLUBS, DIAMONDS, filled, HEARTS, JOKER, playingGame, seated, SPADES } from './support.ts';

const FIVES: Meld = { kind: 'run', suit: HEARTS, start: 5, cards: [card(5, HEARTS), JOKER, card(7, HEARTS)] };

function seen(game: Game): TableView {
  const { table } = view({ seats: [], game }, 0, new Set());
  assert.ok(table);
  return table;
}

function turn(hand: number[], opened: boolean, melds: Meld[], top: number): Move[] {
  const room = filled(['Anna', 'Bea']);
  const game = playingGame([seated(hand, opened), seated([card(2, CLUBS), card(4, CLUBS), card(9, CLUBS)], true)], [card(3, CLUBS)], [top]);
  room.game = { ...game, phase: 'draw', melds, places: melds.map(() => ({ x: 0.5, y: 0.1 })) };
  const moves: Move[] = [];
  while (room.game.turn === 0 && room.game.outcome === null) {
    moves.push(decide(seen(room.game), 0));
    apply(room, 0, decide(seen(room.game), 0));
  }
  return moves;
}

test('games between bots are made of legal moves and reach an end', () => {
  for (const names of [['A', 'B'], ['A', 'B', 'C', 'D'], ['A', 'B', 'C', 'D', 'E', 'F']]) {
    const room = filled(names);
    apply(room, 0, { type: 'start' });
    let moves = 0;
    while (room.game !== null && room.game.phase !== 'over') {
      const { phase, turn: seat } = room.game;
      const { table } = view(room, seat, new Set());
      assert.ok(table);
      apply(room, seat, phase === 'scored' ? { type: 'next' } : decide(table, seat));
      moves = phase === 'scored' ? 0 : moves + 1;
      assert.ok(moves < 5000, 'a hand never ends');
    }
  }
});

test('a bot takes the pile card that lets it open, and leaves the one it cannot use', () => {
  const kings = [card(13, SPADES), card(13, HEARTS)];
  const queens = [card(12, SPADES), card(12, HEARTS), card(12, DIAMONDS)];
  const hand = [...kings, ...queens, card(2, CLUBS), card(8, HEARTS)];
  assert.deepEqual(turn(hand, false, [], card(13, DIAMONDS)).map(move => move.type), ['take', 'stage', 'discard']);
  assert.equal(turn(hand, false, [], card(6, DIAMONDS))[0]?.type, 'draw');
  assert.equal(turn([...kings, card(3, HEARTS), card(3, SPADES)], false, [], card(13, DIAMONDS))[0]?.type, 'draw');
});

test('a bot frees a joker it can lay down again at once', () => {
  const hand = [card(6, HEARTS), card(9, HEARTS), card(10, DIAMONDS)];
  assert.deepEqual(turn(hand, true, [FIVES], card(1, SPADES)).map(move => move.type), ['draw', 'swap', 'attach', 'attach', 'discard']);
});
