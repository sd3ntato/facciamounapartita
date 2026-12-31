import assert from 'node:assert/strict';
import test from 'node:test';
import { finds, plain } from '../src/finding.ts';

void test('a game is found by a part of its name, and with one slip in a long word', () => {
  const words = plain('Zecchinetta con le fiches finte');
  for (const asked of ['zec', 'zechinetta', 'zecchineta', 'zecchinetra', 'fiches zecch', '']) assert.ok(finds(words, asked), asked);
  for (const asked of ['scopa', 'zcc', 'briscola', 'zekkinetta']) assert.ok(!finds(words, asked), asked);
});
