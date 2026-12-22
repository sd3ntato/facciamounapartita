import assert from 'node:assert/strict';
import test from 'node:test';
import { decide } from '../src/scala40/bot/decide.ts';
import { apply, filled, view } from './support.ts';

test('games between bots are made of legal moves and reach an end', () => {
  for (const names of [['A', 'B'], ['A', 'B', 'C', 'D'], ['A', 'B', 'C']]) {
    const room = filled(names);
    apply(room, 0, { type: 'start' });
    let moves = 0;
    while (room.game !== null && room.game.phase !== 'over') {
      const { phase, turn: seat } = room.game;
      const { table } = view(room, seat, new Set());
      assert.ok(table);
      apply(room, seat, phase === 'scored' ? { type: 'next' } : decide(table, seat, [0]));
      moves = phase === 'scored' ? 0 : moves + 1;
      assert.ok(moves < 5000, 'a hand never ends');
    }
  }
});
