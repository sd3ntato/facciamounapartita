import assert from 'node:assert/strict';
import { test } from 'node:test';
import { credentialIn, doorOf } from '../src/client/social/door.ts';

const TRIP = { state: 'there', nonce: 'once' };

function signed(nonce: string): string {
  return `head.${Buffer.from(JSON.stringify({ nonce, given_name: 'Zoë?>' })).toString('base64url')}.seal`;
}

test('the door to Google says where to come back and what was asked', () => {
  const door = new URL(doorOf('https://facciamounapartita.it/accedi', TRIP));
  assert.equal(door.origin, 'https://accounts.google.com');
  assert.equal(door.searchParams.get('redirect_uri'), 'https://facciamounapartita.it/accedi');
  assert.deepEqual([door.searchParams.get('state'), door.searchParams.get('nonce')], ['there', 'once']);
});

test('only the answer to this trip brings a credential', () => {
  const good = signed('once');
  assert.equal(credentialIn(`#state=there&id_token=${good}`, TRIP), good);
  assert.equal(credentialIn('', TRIP), null);
  assert.equal(credentialIn('#state=there&error=access_denied', TRIP), null);
  assert.throws(() => credentialIn(`#state=elsewhere&id_token=${good}`, TRIP), /nobody asked/);
  assert.throws(() => credentialIn(`#state=there&id_token=${good}`, null), /nobody asked/);
  assert.throws(() => credentialIn(`#state=there&id_token=${signed('twice')}`, TRIP), /another trip/);
  assert.throws(() => credentialIn('#state=there&error=server_error', TRIP), /refused: server_error/);
});
