import assert from 'node:assert/strict';
import test from 'node:test';
import { keepTester } from '../../src/worker/testers.ts';
import { world } from './support.ts';

function asking(body: unknown): Request {
  const text = JSON.stringify(body);
  return new Request('https://facciamounapartita.it/api/testers', { method: 'POST', headers: { 'Content-Length': String(text.length) }, body: text });
}

test('who wants to try the app is kept once, and what is not an address is refused', async () => {
  const { db, close } = await world();
  try {
    for (const email of ['Anna@example.com', 'anna@example.com', 'bea@mail.example.it']) assert.equal((await keepTester(asking({ email }), { DB: db })).status, 204);
    for (const email of ['anna', 'anna@example', '<b>@example.com', 'a b@example.com', `${'a'.repeat(250)}@example.com`, 1, null]) assert.equal((await keepTester(asking({ email }), { DB: db })).status, 400, String(email));
    const { results } = await db.prepare('SELECT email FROM testers ORDER BY email').all<{ email: string }>();
    assert.deepEqual(results.map(({ email }) => email), ['anna@example.com', 'bea@mail.example.it']);
  } finally {
    await close();
  }
});
