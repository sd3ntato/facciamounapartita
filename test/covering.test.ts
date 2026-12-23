import assert from 'node:assert/strict';
import test from 'node:test';
import { secretOf, sit } from '../src/game/command.ts';
import { apply, botTurn, cover, filled, tally, view } from './support.ts';

test('a bot can play for someone who left, until they come back', () => {
  const room = filled(['Anna', 'Bea']);
  assert.throws(() => { cover(room, 0, seat => seat === 0); }, /non è ancora iniziata/);
  apply(room, 0, { type: 'start' });
  assert.ok(room.game);
  cover(room, 0, seat => seat === 0);
  assert.deepEqual(view(room, 0, new Set([0])).seats.map(seat => [seat.name, seat.online]), [['Anna', true], ['Bea (bot)', true]]);
  assert.deepEqual(view(room, 0, new Set([0])).seats.map(seat => seat.bot), [false, true]);
  room.game.turn = 1;
  assert.equal(botTurn(room), 1);
  sit(room, null, { type: 'resume', token: secretOf(room, 1), session: null }, null, () => true);
  assert.equal(botTurn(room), null);
});

test('a card taken from the pile goes back when a bot takes over the turn', () => {
  const room = filled(['Anna', 'Bea']);
  apply(room, 0, { type: 'start' });
  assert.ok(room.game);
  room.game.turn = 1;
  apply(room, 1, { type: 'take' });
  cover(room, 0, seat => seat === 0);
  assert.deepEqual([room.game.phase, room.game.taken], ['draw', null]);
});

test('the cards somebody was laying go back to the hand when a bot takes over', () => {
  const room = filled(['Anna', 'Bea']);
  apply(room, 0, { type: 'start' });
  assert.ok(room.game);
  room.game.turn = 1;
  apply(room, 1, { type: 'draw' });
  const [first] = room.game.players[1]?.hand ?? [];
  assert.ok(first !== undefined);
  apply(room, 1, { type: 'stage', groups: [{ key: 0, cards: [first], at: { x: 0.5, y: 0.5 } }], live: false });
  cover(room, 0, seat => seat === 0);
  assert.deepEqual([room.game.phase, room.game.draft], ['play', []]);
});

test('a covered seat wins and closes nothing for its account', () => {
  const room = filled(['Anna', 'Bea']);
  room.seats = room.seats.map((seat, index) => ({ ...seat, account: `google-${String(index)}`, covered: index === 1 }));
  apply(room, 0, { type: 'start' });
  assert.ok(room.game);
  const after = structuredClone(room);
  assert.ok(after.game);
  after.game.players = after.game.players.map((held, index) => (index === 0 ? { ...held, score: 120, out: true } : held));
  after.game.phase = 'over';
  after.game.outcome = { closer: 1, penalties: [120, 0] };
  assert.deepEqual(tally(room, after), [{ account: 'google-0', played: 1, won: 0, closed: 0 }, { account: 'google-1', played: 1, won: 0, closed: 0 }]);
});

test('a player who is already out cannot hand the others to bots', () => {
  const room = filled(['Anna', 'Bea', 'Ciro']);
  apply(room, 0, { type: 'start' });
  assert.ok(room.game);
  room.game.players = room.game.players.map((held, index) => (index === 0 ? { ...held, out: true } : held));
  assert.throws(() => { cover(room, 0, seat => seat === 0); }, /già fuori/);
  cover(room, 1, seat => seat === 1);
  assert.deepEqual(room.seats.map(seat => seat.covered), [false, false, true]);
});
