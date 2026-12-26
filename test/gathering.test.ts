import assert from 'node:assert/strict';
import test from 'node:test';
import { companions, distinct, gathered, present, type Ticket } from '../src/game/gathering.ts';
import { SCALA40 } from '../src/scala40/rules.ts';
import { validName } from '../src/game/naming.ts';

function ticket(name: string, size: 2 | 4, since: number, account: string | null): Ticket {
  return { name, account, size, since, seen: since, device: `${name} device`, playing: false, offer: null };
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
  const room = gathered(SCALA40, [{ name: 'Anna', account: null }, { name: 'anna', account: 'google-anna' }], 2, null);
  assert.deepEqual(room.seats.map(seat => [seat.name, seat.account]), [['Anna', null], ['anna 2', 'google-anna']]);
  assert.equal(room.size, 2);
  assert.equal(room.game?.phase, 'draw');
});

test('two people looking for a table of four meet at once, each beside a bot', () => {
  const pair = [ticket('Anna', 4, 1, null), ticket('Bea', 4, 2, null)];
  assert.deepEqual(companions(pair, 4)?.map(one => one.name), ['Anna', 'Bea']);
  const room = gathered(SCALA40, pair, 4, null);
  assert.deepEqual(room.seats.map(seat => [seat.name, seat.bot]), [['Anna', false], ['Bea', false], ['Bot', true], ['Bot 2', true]]);
});

test('whoever already has an offer is not offered to others', () => {
  const taken = { ...ticket('Anna', 2, 1, null), offer: { code: 'x', until: 5, accepted: false } };
  assert.equal(companions([taken, ticket('Bea', 2, 2, null)], 2), null);
});

test('a long name made different still fits', () => {
  const twins = gathered(SCALA40, [{ name: 'Abcdefghijklmnop', account: null }, { name: 'Abcdefghijklmnop', account: null }], 2, null);
  assert.deepEqual(twins.seats.map(seat => [seat.name, validName(seat.name)]), [['Abcdefghijklmnop', true], ['Abcdefghijklmn 2', true]]);
});

test('a waiting player whose page stopped answering is left out', () => {
  const waiting = ticket('Anna', 2, 0, null);
  assert.equal(present(waiting, 60_000), true);
  assert.equal(present(waiting, 200_000), false);
  assert.equal(present({ ...waiting, seen: 100_000 }, 200_000), true);
});

test('two tabs of the same browser never meet, and the latest one counts', () => {
  const tabs = [ticket('Anna', 2, 1, null), { ...ticket('Bea', 2, 2, null), device: 'Anna device' }];
  assert.equal(companions(tabs, 2), null);
  assert.deepEqual(companions([...tabs, ticket('Ciro', 2, 3, null)], 2)?.map(one => one.name), ['Bea', 'Ciro']);
  assert.equal(distinct(tabs).length, 1);
});

test('names are letters or numbers, with spaces and dashes only inside', () => {
  assert.deepEqual(['Anna', 'anna 2', "D'Amico", 'Ünal-B'].map(validName), [true, true, true, true]);
  assert.deepEqual(['', 'Anna!', ' Anna', 'abcdefghijklmnopq'].map(validName), [false, false, false, false]);
});
