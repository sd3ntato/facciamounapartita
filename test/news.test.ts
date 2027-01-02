import assert from 'node:assert/strict';
import test from 'node:test';
import { isNews, QUIET, type Told, YOURS } from '../src/client/news.ts';

const yours = (text: string): Told => ({ text, scene: YOURS });
const quiet = (text: string): Told => ({ text, scene: QUIET });
const during = (scene: string, text: string): Told => ({ text, scene });

test('the first message and the same message drawn again are not news', () => {
  assert.equal(isNews(null, yours('tocca a te: gioca una carta')), false);
  assert.equal(isNews(yours('tocca a te: gioca una carta'), yours('tocca a te: gioca una carta')), false);
});

test('your turn, a new advice and a refusal are news', () => {
  assert.equal(isNews(quiet('tocca a Bot'), yours('tocca a te: gioca una carta')), true);
  assert.equal(isNews(yours('tocca a te: pesca'), yours('scarta una carta')), true);
});

test('the turns of the others and a number that changes are not news', () => {
  assert.equal(isNews(yours('tocca a te: gioca una carta'), quiet('tocca a Bot')), false);
  assert.equal(isNews(yours('apertura 12 su 40 · si calano quando scarti'), yours('apertura 30 su 40 · si calano quando scarti')), false);
  assert.equal(isNews(yours('tocca a te: hai 5'), yours('tocca a te: hai 5½')), false);
});

test('a scene that plays by itself is news only when it begins', () => {
  assert.equal(isNews(quiet('tocca a Bot'), during('taken', 'prendi tu')), true);
  assert.equal(isNews(yours('tocca a te: scegli da che carta partire'), during('run', 'giochi tu, ora serve un 5')), true);
  assert.equal(isNews(during('run', 'giochi tu, ora serve un 5'), during('run', 'gioca Bot, ora serve un fante')), false);
  assert.equal(isNews(during('gather', 'si scoprono le carte'), during('shown', 'prendi tu: coppia')), true);
});
