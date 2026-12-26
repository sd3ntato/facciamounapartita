import assert from 'node:assert/strict';
import test from 'node:test';
import { errors, SignJWT } from 'jose';
import { GameError } from '../../src/game/errors.ts';
import { claimOf, sessionKey } from '../../src/worker/sessions.ts';
import { checked } from '../../src/worker/verified.ts';

const key = sessionKey('a session secret long enough for the test');

test('an expired session is refused like any other bad session', async () => {
  const session = await new SignJWT().setProtectedHeader({ alg: 'HS256' }).setIssuer('scala40').setSubject('player').setExpirationTime(Math.floor(Date.now() / 1000) - 60).sign(key);
  await assert.rejects(claimOf(session, key), GameError);
});

test('a session with a critical header the server does not know is refused', async () => {
  const session = await new SignJWT().setProtectedHeader({ alg: 'HS256', crit: ['seat'], seat: 1 }).setIssuer('scala40').setSubject('player').sign(key, { crit: { seat: true } });
  await assert.rejects(claimOf(session, key), GameError);
});

test('a token without a key id matching several keys is refused, a key set timeout is not', async () => {
  await assert.rejects(checked(Promise.reject(new errors.JWKSMultipleMatchingKeys()), 'refused'), GameError);
  await assert.rejects(checked(Promise.reject(new errors.JWKSTimeout()), 'refused'), errors.JWKSTimeout);
});
