import assert from 'node:assert/strict';
import test from 'node:test';
import { hex, proofOf, recoveryCode, recoveryProof, sealed, weak } from '../../src/password.ts';
import { OFFICIAL, slugOf } from '../../src/social.ts';
import { accountOf, renewed as renewedSession } from '../../src/worker/sessions.ts';
import { Refused } from '../../src/worker/requests.ts';
import { changePassword, enterWith, leaveAll, register, renewRecovery, salt } from '../../src/worker/social/access.ts';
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
    const { env } = visitor({});
    const proof = await proofOf('carte in tavola', SALT);
    await assert.rejects(register(visitor({ name: 'ànna', salt: SALT, proof, recovery: SALT })), /questo nome è già preso/u);
    await assert.rejects(register(visitor({ name: 'Bea', salt: SALT, proof: 'carte in tavola' })), /messaggio non valido/u);
    const { session, name } = await register(visitor({ name: 'Bea', salt: SALT, proof, recovery: SALT }));
    const account = await accountOf(env, session);
    const known = await me(ask(account, NOON, {}));
    assert.deepEqual([name, known.profile?.name, known.locked, (await me(ask('google-Anna', NOON, {}))).locked], ['Bea', 'Bea', true, false]);
    assert.equal(await salt(visitor({ name: 'bea' })), SALT);
    for (const other of ['Anna', 'Nessuno']) assert.match(await salt(visitor({ name: other })), /^[0-9a-f]{64}$/u);
    assert.equal((await db.prepare('SELECT seal FROM passwords').first<string>('seal'))?.includes(proof), false);
    assert.equal(await accountOf(env, (await enterWith(visitor({ name: 'BEA', proof }))).session), account);
    const wrong = await proofOf('carte in tavolo', SALT);
    for (const [called, given] of [['Bea', wrong], ['Anna', proof], ['Nessuno', proof]]) await assert.rejects(enterWith(visitor({ name: called, proof: given })), Refused);
    const kept = () => db.prepare('SELECT recovery FROM passwords').first<string>('recovery');
    assert.equal(await kept(), await sealed(SALT));
    await assert.rejects(renewRecovery(ask(account, NOON, { proof: wrong, recovery: proof })), /la password di adesso non è giusta/u);
    await renewRecovery(ask(account, NOON, { proof, recovery: proof }));
    assert.equal(await kept(), await sealed(proof));
    const next = { salt: 'b'.repeat(64), renewed: await proofOf('tutta nuova', 'b'.repeat(64)) };
    await assert.rejects(changePassword(ask(account, NOON, { proof: wrong, ...next })), /la password di adesso non è giusta/u);
    await assert.rejects(changePassword(ask('google-Anna', NOON, { proof, ...next })), /questo account non ha una password/u);
    const renewed = await changePassword(ask(account, NOON, { proof, ...next }));
    await assert.rejects(accountOf(env, session), /accesso scaduto/u);
    await assert.rejects(renewedSession(env, session), /accesso scaduto/u);
    const longer = await renewedSession(env, renewed.session);
    assert.equal(await accountOf(env, longer.session), account);
    assert.ok(longer.expires >= renewed.expires);
    assert.deepEqual([await accountOf(env, renewed.session), renewed.name], [account, 'Bea']);
    await leaveAll(ask(account, NOON, {}));
    for (const closed of [renewed, longer]) await assert.rejects(renewedSession(env, closed.session), /accesso scaduto/u);
    await assert.rejects(accountOf(env, renewed.session), /accesso scaduto/u);
    await saveProfile(ask(account, NOON, { name: 'Beatrice', avatar: known.profile?.avatar }));
    await assert.rejects(enterWith(visitor({ name: 'Beatrice', proof })), Refused);
    await enterWith(visitor({ name: 'Beatrice', proof: next.renewed }));
    await assert.rejects(deleteAccount(ask(account, NOON, {})), /scrivi la password di adesso/u);
    await assert.rejects(deleteAccount(ask(account, NOON, { proof })), /la password di adesso non è giusta/u);
    await deleteAccount(ask(account, NOON, { proof: next.renewed }));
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

test('passwords easy to guess are told apart', () => {
  for (const password of ['password', 'Password1!', '12345678', 'aaaaaaaa', 'anna2026']) assert.ok(weak(password, 'Anna'), password);
  for (const password of ['carte in tavola', 'tutta nuova', 'g7-Kwq2p']) assert.ok(!weak(password, 'Anna'), password);
});

test('one connection makes only so many accounts a day', async () => {
  const here = await world();
  try {
    const born = (name: string, now: number) => register(here.ask(null, now, { name, salt: SALT, proof: SALT, recovery: SALT }));
    for (let made = 0; made < 10; made++) await born(`Uno${String(made)}`, NOON);
    await assert.rejects(born('Undici', NOON), /riprova domani/u);
    await born('Undici', NOON + 24 * 60 * 60 * 1000);
    assert.equal(await here.db.prepare('SELECT COUNT(*) AS kept FROM rations').first('kept'), 1);
  } finally {
    await here.close();
  }
});

test('a recovery code is read the same however it is typed', async () => {
  const code = recoveryCode();
  assert.match(code, /^(?:[A-Z2-9]{4}-){3}[A-Z2-9]{4}$/u);
  assert.equal(await recoveryProof(code), await recoveryProof(` ${code.toLowerCase().replaceAll('-', ' ')} `));
  assert.notEqual(await recoveryProof(code), await recoveryProof(recoveryCode()));
});

test('the reserved name cannot be registered, and its holder enters with it', async () => {
  const here = await world();
  try {
    const visitor = (body: Readonly<Record<string, unknown>>) => here.ask(null, NOON, body);
    const proof = await proofOf('carte in tavola', SALT);
    await assert.rejects(register(visitor({ name: OFFICIAL, salt: SALT, proof, recovery: SALT })));
    await register(visitor({ name: 'annunci sito', salt: SALT, proof, recovery: SALT }));
    await here.db.prepare('UPDATE profiles SET name = ?1, slug = ?2, look = ?2').bind(OFFICIAL, slugOf(OFFICIAL)).run();
    assert.equal(await salt(visitor({ name: OFFICIAL })), SALT);
    assert.equal((await enterWith(visitor({ name: OFFICIAL, proof }))).name, OFFICIAL);
  } finally {
    await here.close();
  }
});
