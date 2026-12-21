import assert from 'node:assert/strict';
import test from 'node:test';
import { apply } from '../src/game/command.ts';
import type { Room } from '../src/game/room.ts';
import type { Draft } from '../src/game/state.ts';
import { card, CLUBS, DIAMONDS, filled, HEARTS, JOKER, playingGame, seated, SPADES } from './support.ts';

const AT = { x: 0.5, y: 0.5 };
const KINGS: Draft = { key: 0, cards: [card(13, SPADES), card(13, HEARTS), card(13, DIAMONDS)], at: AT };
const QUEENS: Draft = { key: 1, cards: [card(12, SPADES), card(12, HEARTS), card(12, DIAMONDS)], at: AT };
const EIGHT = card(8, CLUBS);
const SIX = card(6, CLUBS);
const LAST = card(2, DIAMONDS);

function opening(groups: Draft[], middle: number): Room {
  const room = filled(['Anna', 'Bea']);
  room.game = playingGame([seated([...KINGS.cards, ...QUEENS.cards, EIGHT, SIX, LAST], false), seated([card(3, HEARTS)], true)], [], [card(4, CLUBS)]);
  room.game.melds = [{ kind: 'run', suit: CLUBS, start: 5, cards: [card(5, CLUBS), middle, card(7, CLUBS)] }];
  room.game.places = [AT];
  apply(room, 0, { type: 'stage', groups, live: false });
  return room;
}

test('a player can attach and close in the turn they open', () => {
  const room = opening([KINGS, QUEENS], JOKER);
  apply(room, 0, { type: 'swap', meld: 0, card: SIX });
  apply(room, 0, { type: 'attach', meld: 0, cards: [EIGHT] });
  apply(room, 0, { type: 'attach', meld: 1, cards: [JOKER] });
  assert.deepEqual([room.game?.melds.length, room.game?.places.length, room.game?.draft, room.game?.players[0]?.hand], [3, 3, [], [LAST]]);
  apply(room, 0, { type: 'discard', card: LAST });
  assert.deepEqual([room.game?.phase, room.game?.outcome?.closer], ['scored', 0]);
});

test('attaching before the opening is worth forty points is refused and changes nothing', () => {
  const room = opening([KINGS], SIX);
  const before = structuredClone(room);
  assert.throws(() => { apply(structuredClone(room), 0, { type: 'attach', meld: 0, cards: [EIGHT] }); }, /servono 40 punti, ne hai 30/);
  assert.throws(() => { apply(opening([], SIX), 0, { type: 'attach', meld: 0, cards: [EIGHT] }); }, /prima devi aprire/);
  assert.deepEqual(room, before);
});

test('putting the pile card back also takes back an opening made in between', () => {
  const room = opening([], SIX);
  assert.ok(room.game);
  room.game.phase = 'draw';
  apply(room, 0, { type: 'take' });
  apply(room, 0, { type: 'stage', groups: [KINGS, QUEENS], live: false });
  apply(room, 0, { type: 'attach', meld: 0, cards: [EIGHT] });
  apply(room, 0, { type: 'undo' });
  assert.deepEqual([room.game.melds.length, room.game.places.length, room.game.players[0]?.opened, room.game.players[0]?.hand.length], [1, 1, false, 9]);
});
