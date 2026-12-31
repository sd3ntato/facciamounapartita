import assert from 'node:assert/strict';
import test from 'node:test';
import { gamePages } from '../scripts/pages.ts';
import { studied } from '../src/game/kin.ts';
import type { GameName } from '../src/game/rules.ts';

void test('only the games with a strategy page link to it', async () => {
  for (const { file, html } of await gamePages()) {
    const game = file.replace('.html', '') as GameName;
    assert.equal(html.includes(`href="/${game}/strategia"`), studied(game), game);
  }
});
