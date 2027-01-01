import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { hostOf, wayOf } from '../src/saving.ts';

test('saving the app is explained where it can be done, and nowhere else', () => {
  assert.equal(wayOf({ browser: 'safari', system: 'iphone' }), 'share');
  assert.equal(wayOf({ browser: 'firefox', system: 'ipad' }), 'share');
  assert.equal(wayOf({ browser: 'chrome', system: 'iphone' }), 'address');
  assert.equal(wayOf({ browser: 'chrome', system: 'android' }), 'menu');
  for (const system of ['iphone', 'ipad', 'android'] as const) assert.equal(wayOf({ browser: 'saved', system }), null);
  for (const browser of ['facebook', 'instagram', 'google', 'app'] as const) {
    assert.deepEqual([wayOf({ browser, system: 'iphone' }), wayOf({ browser, system: 'android' }), hostOf({ browser })], ['share', 'menu', browser]);
  }
  for (const browser of ['saved', 'safari', 'chrome', 'firefox'] as const) assert.equal(hostOf({ browser }), null);
  for (const system of ['mac', 'windows', 'linux'] as const) assert.equal(wayOf({ browser: 'chrome', system }), null);
});

test('the home and every game save the same app, which opens the home', async () => {
  const manifest = JSON.parse(await readFile('site/app.webmanifest', 'utf8')) as { readonly start_url: string; readonly scope: string };
  assert.deepEqual([manifest.start_url, manifest.scope], ['/', '/']);
  for (const file of ['site/index.html', 'scripts/game.html']) {
    const html = await readFile(file, 'utf8');
    assert.ok(html.includes('<link rel="manifest" href="/app.webmanifest">') && html.includes("manifest-src 'self'"), file);
  }
});
