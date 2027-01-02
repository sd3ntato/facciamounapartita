import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Game } from '../src/scala40/state.ts';
import { SCALA40_KIND } from '../src/worker/scala40.ts';
import { playingGame, seated } from './support.ts';

function aged(game: Game): Game {
  const { seed, ...old } = game;
  assert.equal(seed, '');
  return old as unknown as Game;
}

test('an older table is mended, together with the one kept to put a taken card back', () => {
  const before = aged(playingGame([seated([1], true), seated([2], true)], [3], [4]));
  const { game } = SCALA40_KIND.mended({ size: 2, quick: false, daily: null, cup: null, past: 0, seats: [], game: { ...before, taken: { card: 4, before } }, recording: null, hands: [] });
  for (const mended of [game, game?.taken?.before]) {
    assert.ok(mended);
    assert.equal(typeof mended.seed, 'string');
    assert.notEqual(mended.seed, '');
  }
});
