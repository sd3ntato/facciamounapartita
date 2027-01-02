import assert from 'node:assert/strict';
import test from 'node:test';
import { chooseTaste, followTastes, forgetUnsent, savedTaste, sentTastes, unsentTastes } from '../src/client/tastes.ts';

function device(t: test.TestContext, kept: Readonly<Record<string, string>>): void {
  const items = new Map(Object.entries(kept));
  const real = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (key: string) => items.get(key) ?? null, setItem: (key: string, value: string) => { items.set(key, value); }, removeItem: (key: string) => { items.delete(key); } } });
  t.after(() => { if (real !== undefined) Object.defineProperty(globalThis, 'localStorage', real); });
}

test('a device gives the account what it lacks and takes the rest', t => {
  device(t, { 'scala40-french-deck': 'francesi-teatro', 'scala40-theme': 'dark' });
  assert.equal(followTastes({ theme: 'light', language: 'en' }), true);
  assert.deepEqual([savedTaste('theme'), savedTaste('language'), savedTaste('french')], ['light', 'en', 'francesi-teatro']);
  assert.deepEqual(unsentTastes(), { french: 'francesi-teatro' });
  sentTastes({ french: 'francesi-teatro' });
  assert.equal(followTastes({ theme: '', language: 'en', french: 'francesi-teatro' }), true);
  assert.deepEqual([savedTaste('theme'), unsentTastes()], ['', {}]);
});

test('a choice not yet sent is never undone by the account', t => {
  device(t, {});
  chooseTaste('french', 'francesi-cotto');
  assert.equal(followTastes({ french: 'cards' }), false);
  assert.equal(savedTaste('french'), 'francesi-cotto');
  const sent = unsentTastes();
  chooseTaste('french', 'cards');
  sentTastes(sent);
  assert.deepEqual(unsentTastes(), { french: 'cards' });
  forgetUnsent();
  assert.deepEqual(unsentTastes(), {});
});
