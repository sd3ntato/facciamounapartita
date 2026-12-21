import assert from 'node:assert/strict';
import test from 'node:test';
import { apply } from '../src/game/command.ts';
import type { Room } from '../src/game/room.ts';
import { winner } from '../src/game/score.ts';
import { card, CLUBS, filled, HEARTS, playingGame, seated, SPADES } from './support.ts';

function closing(names: string[], score: number): Room {
  const room = filled(names);
  apply(room, 0, { type: 'bot' });
  apply(room, 0, { type: 'bot' });
  const people = names.map(() => ({ ...seated([card(13, HEARTS)], true), score }));
  const bots = [40, 20].map(lost => ({ ...seated([card(2, CLUBS)], true), score: lost }));
  room.game = playingGame([...people, ...bots], [card(5, SPADES)], []);
  room.game.turn = names.length;
  apply(room, names.length, { type: 'discard', card: card(2, CLUBS) });
  return room;
}

test('the game ends when only bots are left, and the bot with fewer points wins', () => {
  const room = closing(['Anna'], 95);
  assert.ok(room.game);
  assert.equal(room.game.phase, 'over');
  assert.equal(winner(room.game), 2);
  apply(room, 0, { type: 'next' });
  assert.equal(room.game, null);
});

test('the game goes on while a person is still in', () => {
  assert.equal(closing(['Anna'], 10).game?.phase, 'scored');
});
