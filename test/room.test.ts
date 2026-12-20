import assert from 'node:assert/strict';
import test from 'node:test';
import { apply, secretOf } from '../src/game/command.ts';
import type { Room } from '../src/game/room.ts';
import { view } from '../src/game/view.ts';

function filled(names: string[]): Room {
  const room: Room = { seats: [], game: null };
  for (const name of names) apply(room, null, { type: 'join', name, token: null });
  return room;
}

test('players take seats once, by a name nobody else has', () => {
  const room = filled(['Anna', 'Bea']);
  assert.throws(() => apply(room, null, { type: 'join', name: 'anna', token: null }), /già al tavolo/);
  assert.equal(apply(room, null, { type: 'join', name: 'Zoe', token: secretOf(room, 1) }), 1);
  assert.throws(() => apply(room, 0, { type: 'join', name: 'Zoe', token: null }), /già seduto/);
  assert.throws(() => filled(['A', 'B', 'C', 'D', 'E', 'F', 'G']), /pieno/);
});

test('a game starts with two players and deals every card once', () => {
  const lonely = filled(['Anna']);
  assert.throws(() => apply(lonely, 0, { type: 'start' }), /almeno 2/);
  const room = filled(['Anna', 'Bea', 'Ciro']);
  apply(room, 0, { type: 'start' });
  assert.throws(() => apply(room, null, { type: 'join', name: 'Dario', token: null }), /già iniziata/);
  const game = room.game;
  assert.ok(game);
  const cards = [...game.stock, ...game.discard, ...game.players.flatMap(held => held.hand)];
  assert.deepEqual([new Set(cards).size, cards.length], [108, 108]);
  assert.deepEqual(game.players.map(held => held.hand.length), [13, 13, 13]);
  assert.ok((game.discard[0] ?? 0) < 104);
});

test('the view hides the other hands', () => {
  const room = filled(['Anna', 'Bea']);
  apply(room, 0, { type: 'start' });
  const seen = view(room, 1, new Set([1]));
  const table = seen.table;
  assert.ok(table);
  assert.equal(table.hand?.length, 13);
  assert.deepEqual(table.players.map(held => held.cards), [13, 13]);
  assert.equal(JSON.stringify(seen).includes('token'), false);
  assert.equal(view(room, null, new Set()).table?.hand, null);
});
