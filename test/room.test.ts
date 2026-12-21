import assert from 'node:assert/strict';
import test from 'node:test';
import { apply, secretOf, sit } from '../src/game/command.ts';
import { view } from '../src/game/view.ts';
import { filled } from './support.ts';

test('players take seats once, by a name nobody else has', () => {
  const room = filled(['Anna', 'Bea']);
  assert.throws(() => sit(room, null, { type: 'join', name: 'anna', session: null }, null), /già al tavolo/);
  assert.equal(sit(room, null, { type: 'resume', token: secretOf(room, 1), session: null }, null), 1);
  assert.equal(sit(room, null, { type: 'resume', token: null, session: null }, null), null);
  assert.throws(() => sit(room, 0, { type: 'join', name: 'Zoe', session: null }, null), /già seduto/);
  assert.throws(() => filled(['A', 'B', 'C', 'D', 'E', 'F', 'G']), /pieno/);
});

test('a game starts with two players and deals every card once', () => {
  const lonely = filled(['Anna']);
  assert.throws(() => { apply(lonely, 0, { type: 'start' }); }, /almeno 2/);
  const room = filled(['Anna', 'Bea', 'Ciro']);
  apply(room, 0, { type: 'start' });
  assert.throws(() => sit(room, null, { type: 'join', name: 'Dario', session: null }, null), /già iniziata/);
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

test('a Google account gets its seat back from any device, even mid game', () => {
  const room = filled(['Anna']);
  assert.equal(sit(room, null, { type: 'join', name: 'Bea', session: 'signed' }, 'google-bea'), 1);
  apply(room, 0, { type: 'start' });
  assert.equal(sit(room, null, { type: 'resume', token: null, session: 'signed' }, 'google-bea'), 1);
  assert.equal(sit(room, null, { type: 'join', name: 'Bea', session: 'signed' }, 'google-bea'), 1);
  assert.equal(sit(room, null, { type: 'resume', token: null, session: 'signed' }, 'google-ciro'), null);
});
