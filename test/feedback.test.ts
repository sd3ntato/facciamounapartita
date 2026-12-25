import assert from 'node:assert/strict';
import test from 'node:test';
import { opinion } from '../src/worker/opinion.ts';

const GIVEN = { game: 'scopa', device: 'telefono', text: 'bello!\n\tma manca il tressette' };

test('feedback is kept as written, with the game and the device', () => {
  assert.deepEqual(opinion(GIVEN), GIVEN);
  assert.equal(opinion({ ...GIVEN, game: 'tornei' }).game, 'tornei');
});

test('feedback the page would not send is refused', () => {
  for (const changes of [{ game: 'poker' }, { device: 'tv' }, { text: '  ' }, { text: 'a'.repeat(1001) }, { text: 'a\u0000b' }, { text: 1 }]) assert.throws(() => opinion({ ...GIVEN, ...changes }), JSON.stringify(changes).slice(0, 40));
});
