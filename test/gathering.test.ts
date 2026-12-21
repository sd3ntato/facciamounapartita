import assert from 'node:assert/strict';
import test from 'node:test';
import { companions, gathered, type Ticket } from '../src/game/gathering.ts';

function ticket(name: string, size: 2 | 4, since: number, account: string | null): Ticket {
  return { name, account, size, since };
}

test('the players waiting longest for the same size are matched first', () => {
  const tickets = [ticket('Ciro', 2, 3, null), ticket('Anna', 2, 1, null), ticket('Dino', 4, 0, null), ticket('Bea', 2, 2, null)];
  assert.deepEqual(companions(tickets, 2)?.map(one => one.name), ['Anna', 'Bea']);
  assert.equal(companions(tickets, 4), null);
});

test('an account is never matched against itself', () => {
  assert.equal(companions([ticket('Anna', 2, 1, 'google-anna'), ticket('Anna', 2, 2, 'google-anna')], 2), null);
});

test('a gathered table starts at once, with the same names made different', () => {
  const room = gathered([{ name: 'Anna', account: null }, { name: 'anna', account: 'google-anna' }], 2);
  assert.deepEqual(room.seats.map(seat => [seat.name, seat.account]), [['Anna', null], ['anna 2', 'google-anna']]);
  assert.equal(room.size, 2);
  assert.equal(room.game?.phase, 'draw');
});
