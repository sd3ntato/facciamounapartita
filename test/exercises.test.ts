import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { GAMES, studied } from '../src/game/kin.ts';
import { decisionOf } from '../src/review/deciding.ts';
import type { Exercise } from '../src/review/report.ts';
import { REVIEWERS } from '../src/review/studies.ts';
import { STRATEGIES } from '../scripts/strategies.ts';

for (const game of GAMES.filter(studied)) void test(`the exercises of ${game} have a best move that can be shown`, async () => {
  const positions = JSON.parse(await readFile(new URL(`../exercises/${game}.json`, import.meta.url), 'utf8')) as Exercise[];
  assert.ok(positions.length >= 4, `only ${String(positions.length)} exercises`);
  const themes = STRATEGIES[game].themes.map(({ id }) => id);
  for (const { theme, game: state, choices } of positions) {
    assert.ok(themes.includes(theme), theme);
    const table = REVIEWERS[game].picture(state);
    assert.equal(table.turn, 0);
    if (game !== 'machiavelli') assert.equal(decisionOf(table, choices), theme);
    assert.equal(new Set(choices.map(({ move }) => JSON.stringify(move))).size, choices.length);
    for (const { move } of choices) assert.equal(REVIEWERS[game].show({ game, state, best: move }).type, 'shown', `${theme}: ${move.type} is not allowed`);
    assert.ok(choices.some(({ grade }) => grade === 'mistake' || grade === 'inaccurate'));
    const best = choices.find(({ grade }) => grade === 'best');
    assert.ok(best !== undefined);
    const shown = REVIEWERS[game].show({ game, state, best: best.move });
    assert.equal(shown.type, 'shown');
    assert.deepEqual(shown.line[0]?.move.cards, best.move.cards);
  }
});
