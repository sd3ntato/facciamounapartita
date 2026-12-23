import assert from 'node:assert/strict';
import test from 'node:test';
import { secretOf, sit } from '../src/game/command.ts';
import { apply, filled, view } from './support.ts';

test('players take seats once, by a name nobody else has', () => {
  const room = filled(['Anna', 'Bea']);
  assert.throws(() => sit(room, null, { type: 'join', name: 'anna', session: null }, null, () => true), /già al tavolo/);
  assert.equal(sit(room, null, { type: 'resume', token: secretOf(room, 1), session: null }, null, () => true), 1);
  assert.equal(sit(room, null, { type: 'resume', token: null, session: null }, null, () => true), null);
  assert.throws(() => sit(room, 0, { type: 'join', name: 'Zoe', session: null }, null, () => true), /già seduto/);
  assert.throws(() => filled(['A', 'B', 'C', 'D', 'E']), /pieno/);
});

test('a game starts with two players and deals every card once', () => {
  const lonely = filled(['Anna']);
  assert.throws(() => { apply(lonely, 0, { type: 'start' }); }, /almeno 2/);
  const room = filled(['Anna', 'Bea', 'Ciro']);
  apply(room, 0, { type: 'start' });
  assert.throws(() => sit(room, null, { type: 'join', name: 'Dario', session: null }, null, () => true), /già iniziata/);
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

test('a finished game starts again when everybody wants to, from zero', () => {
  const room = filled(['Anna', 'Bea']);
  apply(room, 0, { type: 'start' });
  assert.ok(room.game);
  room.game = { ...room.game, phase: 'over', players: room.game.players.map(held => ({ ...held, score: 120, out: true })) };
  apply(room, 1, { type: 'next' });
  assert.deepEqual([room.game.phase, view(room, 0, new Set()).table?.ready], ['over', [1]]);
  apply(room, 0, { type: 'next' });
  assert.deepEqual([room.game.phase, room.game.turn, room.game.players.map(held => [held.hand.length, held.score, held.out])], ['draw', 1, [[13, 0, false], [13, 0, false]]]);
});

test('asking twice for the next hand deals it once, and never in the middle of one', () => {
  const room = filled(['Anna', 'Bea']);
  apply(room, 0, { type: 'start' });
  assert.ok(room.game);
  room.game = { ...room.game, phase: 'scored' };
  apply(room, 0, { type: 'next' });
  const dealt = structuredClone(room.game);
  apply(room, 1, { type: 'next' });
  assert.deepEqual(room.game, dealt);
  apply(room, 1, { type: 'draw' });
  assert.throws(() => { apply(room, 1, { type: 'next' }); }, /non è ancora finita/);
});
