import assert from 'node:assert/strict';
import test from 'node:test';
import { atGame, kinOf, ofGame, othersThan, TITLES } from '../src/game/kin.ts';

const NEWEST = ['marafone', 'bestia', 'sette-e-mezzo', 'cucu'] as const;
const OLDER = ['asso-piglia-tutto', 'tressette-a-perdere', 'scopone-scientifico', 'stoppa', 'briscola-in-5', 'cirulla', 'rubamazzo'] as const;
const VARIANTS = [...OLDER, ...NEWEST];
const FRENCH = ['machiavelli', 'pinnacola', 'canasta', 'dubito', 'pinella', 'ramino-pokerato'] as const;

test('whoever looks for a game is only sent to one with the same cards', () => {
  assert.deepEqual([kinOf('scala40'), kinOf('burraco'), kinOf('ramino')], [['burraco', 'ramino', ...FRENCH], ['scala40', 'ramino', ...FRENCH], ['scala40', 'burraco', ...FRENCH]]);
  assert.deepEqual([kinOf('briscola'), kinOf('scopa'), kinOf('tressette')], [['scopa', 'tressette', ...VARIANTS], ['briscola', 'tressette', ...VARIANTS], ['briscola', 'scopa', ...VARIANTS]]);
});

test('the other games start from the sister game and the ones with the same cards, and never name the game itself', () => {
  assert.deepEqual(othersThan('burraco'), ['pinnacola', 'canasta', 'pinella', 'scala40', 'ramino', 'machiavelli', 'dubito', 'ramino-pokerato', 'briscola', 'scopa', 'tressette', ...OLDER, 'la-fiera', ...NEWEST]);
  assert.deepEqual(othersThan('scopa'), ['scopone-scientifico', 'asso-piglia-tutto', 'cirulla', 'rubamazzo', 'briscola', 'tressette', 'tressette-a-perdere', 'stoppa', 'briscola-in-5', ...NEWEST, 'scala40', 'burraco', 'ramino', 'la-fiera', ...FRENCH]);
});

test('a game that begins with a vowel is played with the right preposition', () => {
  assert.deepEqual([atGame(TITLES['asso-piglia-tutto']), atGame('scopa')], ['ad Asso piglia tutto', 'a scopa']);
  assert.deepEqual([atGame('la fiera'), ofGame('la fiera'), ofGame('scopa')], ['alla fiera', 'della fiera', 'di scopa']);
});
