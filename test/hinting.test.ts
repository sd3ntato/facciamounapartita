import assert from 'node:assert/strict';
import test from 'node:test';
import { shuffledAs } from '../src/game/random.ts';
import { hinting } from '../src/solitaire/hinting.ts';
import { DEAL, fits, isWon, laidOut, type Level, LEVELS, moved, type Spider } from '../src/solitaire/spider.ts';
import { dealt } from '../src/solitaire/winnable.ts';

function followed(level: Level, name: string): Spider {
  const hint = hinting();
  let table = laidOut(dealt(items => shuffledAs(items, name), level), level);
  for (let played = 0; played < 900; played += 1) {
    const move = hint(table);
    if (move === null || isWon(table)) return table;
    assert.ok(fits(table, move));
    table = moved(table, move);
  }
  throw new Error(`the hints of ${name} go round in circles`);
}

test('the hints always end, and with one suit they nearly always win', () => {
  const names = Array.from({ length: 10 }, (_, index) => `hints ${String(index)}`);
  assert.ok(names.filter(name => isWon(followed(1, name))).length >= 8);
  for (const level of LEVELS) followed(level, 'hints to the end');
});

test('a hint never depends on the covered cards, and stays the same until the table changes', () => {
  const table = laidOut(dealt(items => shuffledAs(items, 'seen'), 2), 2);
  const turned = { ...table, columns: table.columns.map(({ cards, covered }) => ({ cards: [...cards.slice(0, covered).reverse(), ...cards.slice(covered)], covered })), stock: [...table.stock].reverse() };
  const hint = hinting();
  assert.deepEqual(hint(table), hinting()(turned));
  assert.equal(hint(table), hint(table));
});

test('with nothing else to do the hint is to deal, and then nothing', () => {
  const kings = { level: 4, columns: Array.from({ length: 10 }, () => ({ cards: [12], covered: 0 })), stock: Array.from({ length: 10 }, () => 12), done: [] } as const;
  assert.deepEqual(hinting()(kings), DEAL);
  assert.equal(hinting()({ ...kings, stock: [] }), null);
});
