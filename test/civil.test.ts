import assert from 'node:assert/strict';
import test from 'node:test';
import { civil } from '../src/game/decency.ts';

test('the wall takes the mild words of a card table and refuses insults and swearing', () => {
  for (const text of ['che culo stasera', 'madonna che carte', 'Ho vinto 21 a 15 a scopa! Prova a battermi', 'grazie a dio era finita', 'Madonna di Campiglio', 'Porco Rosso', 'ti va fatto', 'che culo!', 'minchia!', 'oh dio.', 'abbiamo fatto 21 d 10']) assert.ok(civil(text), text);
  for (const text of ['porco dio', 'dio cane che sfortuna', 'sei uno stronzo', 'v4ffanculo', 'porco, dio!', 'porca madonna']) assert.ok(!civil(text), text);
});
