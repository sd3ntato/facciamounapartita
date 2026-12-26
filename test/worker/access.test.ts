import assert from 'node:assert/strict';
import test from 'node:test';
import { hex, proofOf } from '../../src/password.ts';
import { accountOf, sessionKey } from '../../src/worker/sessions.ts';
import { Refused } from '../../src/worker/requests.ts';
import { changePassword, enterWith, register, salt } from '../../src/worker/social/access.ts';
import { me } from '../../src/worker/social/me.ts';
import { deleteAccount, saveProfile } from '../../src/worker/social/profiles.ts';
import { NOON, people, world } from './support.ts';

const SALT = 'a'.repeat(64);

test('a name and a password open the account, and nothing else does', async () => {
  const here = await world();
  try {
    await people(here, ['Anna']);
    const { ask, db } = here;
    const visitor = (body: Readonly<Record<string, unknown>>) => ask(null, NOON, body);
    const proof = await proofOf('carte in tavola', SALT);
    await assert.rejects(register(visitor({ name: 'ànna', salt: SALT, proof })), /questo nome è già preso/u);
    await assert.rejects(register(visitor({ name: 'Bea', salt: SALT, proof: 'carte in tavola' })), /messaggio non valido/u);
    const { session, name } = await register(visitor({ name: 'Bea', salt: SALT, proof }));
    const account = await accountOf(session, sessionKey(visitor({}).env.SESSION_SECRET));
    const known = await me(ask(account, NOON, {}));
    assert.deepEqual([name, known.profile?.name, known.locked, (await me(ask('google-Anna', NOON, {}))).locked], ['Bea', 'Bea', true, false]);
    assert.equal(await salt(visitor({ name: 'bea' })), SALT);
    for (const other of ['Anna', 'Nessuno']) assert.match(await salt(visitor({ name: other })), /^[0-9a-f]{64}$/u);
    assert.equal((await db.prepare('SELECT seal FROM passwords').first<string>('seal'))?.includes(proof), false);
    assert.equal(await accountOf((await enterWith(visitor({ name: 'BEA', proof }))).session, sessionKey(visitor({}).env.SESSION_SECRET)), account);
    const wrong = await proofOf('carte in tavolo', SALT);
    for (const [called, given] of [['Bea', wrong], ['Anna', proof], ['Nessuno', proof]]) await assert.rejects(enterWith(visitor({ name: called, proof: given })), Refused);
    const next = { salt: 'b'.repeat(64), renewed: await proofOf('tutta nuova', 'b'.repeat(64)) };
    await assert.rejects(changePassword(ask(account, NOON, { proof: wrong, ...next })), /la password di adesso non è giusta/u);
    await assert.rejects(changePassword(ask('google-Anna', NOON, { proof, ...next })), /la password di adesso non è giusta/u);
    await changePassword(ask(account, NOON, { proof, ...next }));
    await saveProfile(ask(account, NOON, { name: 'Beatrice', avatar: known.profile?.avatar }));
    await assert.rejects(enterWith(visitor({ name: 'Beatrice', proof })), Refused);
    await enterWith(visitor({ name: 'Beatrice', proof: next.renewed }));
    await deleteAccount(ask(account, NOON, {}));
    await assert.rejects(enterWith(visitor({ name: 'Beatrice', proof: next.renewed })), Refused);
    assert.equal(await db.prepare('SELECT COUNT(*) AS left FROM passwords').first('left'), 0);
  } finally {
    await here.close();
  }
});

test('the same password with another salt gives another proof', async () => {
  assert.equal(hex(new Uint8Array([0, 255]).buffer), '00ff');
  assert.notEqual(await proofOf('carte in tavola', SALT), await proofOf('carte in tavola', 'b'.repeat(64)));
});
