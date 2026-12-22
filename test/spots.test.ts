import assert from 'node:assert/strict';
import test from 'node:test';
import { spots } from '../src/scala40/bot/spots.ts';
import type { Meld } from '../src/scala40/meld.ts';
import { tableView } from '../src/scala40/table.ts';
import { angleOf, rotate } from '../src/geometry.ts';
import { card, CLUBS, DIAMONDS, HEARTS, playingGame, seated, SPADES } from './support.ts';

const KINGS: Meld = { kind: 'set', rank: 13, cards: [card(13, SPADES), card(13, HEARTS), card(13, CLUBS)] };
const QUEENS: Meld = { kind: 'set', rank: 12, cards: [card(12, SPADES), card(12, HEARTS), card(12, DIAMONDS)] };

test('a bot lays its melds on its own side of the table, wherever it sits', () => {
  for (const seats of [2, 4])
    for (let own = 1; own < seats; own += 1) {
      const table = tableView(playingGame(Array.from({ length: seats }, () => seated([], true)), [], []), own);
      const places = spots(table, [KINGS, QUEENS], { own, watching: [0] });
      for (const at of places) assert.ok(rotate(at, -angleOf(own, seats), 0, 1).y > 0.5, `seat ${String(own)} of ${String(seats)}`);
      assert.notDeepEqual(places[0], places[1]);
    }
});
