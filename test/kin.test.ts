import assert from 'node:assert/strict';
import test from 'node:test';
import { PAGES } from '../scripts/pages.ts';
import { atGame, bluffed, GAMES, kinOf, ofGame, othersThan, TITLES } from '../src/game/kin.ts';

test('whoever looks for a game is only sent to one with the same cards', () => {
  for (const game of GAMES) {
    const { deck } = PAGES[game];
    assert.deepEqual([...kinOf(game), game].sort(), GAMES.filter(other => PAGES[other].deck === deck).sort(), game);
  }
});

test('the other games start from the sister games and the ones with the same cards, and never name the game itself', () => {
  for (const game of GAMES) {
    assert.deepEqual([...othersThan(game)].sort(), GAMES.filter(other => other !== game).sort(), game);
  }
  assert.deepEqual(othersThan('burraco').slice(0, 4), ['pinnacola', 'canasta', 'pinella', 'scala40']);
  assert.deepEqual(othersThan('scopa').slice(0, 6), ['scopone-scientifico', 'asso-piglia-tutto', 'cirulla', 'rubamazzo', 'scopa-a-15', 'briscola']);
  assert.deepEqual(othersThan('terziglio-bolognese').slice(0, 2), ['tarocchino', 'tressette']);
  assert.deepEqual(othersThan('asino').slice(0, 2), ['uomo-nero', 'dubito']);
});

test('a game that begins with a vowel is played with the right preposition', () => {
  assert.deepEqual([atGame(TITLES['asso-piglia-tutto']), atGame('scopa')], ['ad Asso piglia tutto', 'a scopa']);
  assert.deepEqual([atGame('la fiera'), ofGame('la fiera'), ofGame('scopa')], ['alla fiera', 'della fiera', 'di scopa']);
});

test('where chips are bet on hidden cards, a hand is not reviewed among people', () => {
  for (const game of ['stoppa', 'bestia', 'ramino-pokerato', 'la-fiera', 'telesina'] as const) assert.ok(bluffed(game), game);
});
