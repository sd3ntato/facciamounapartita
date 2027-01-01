import assert from 'node:assert/strict';
import test from 'node:test';
import { agreed } from '../src/social.ts';

test('a device joins its favourites to the account once, then follows the account', () => {
  assert.deepEqual(agreed(['scopa'], null, false), ['scopa']);
  assert.deepEqual(agreed(['scopa', 'solitario/spider'], ['solitario/spider'], false), ['solitario/spider', 'scopa']);
  assert.deepEqual(agreed(['scopa', 'solitario/spider'], ['solitario/spider'], true), ['solitario/spider']);
  assert.deepEqual(agreed(['scopa'], [], true), []);
});
