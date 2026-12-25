import assert from 'node:assert/strict';
import test from 'node:test';
import { apply, card, CLUBS, DIAMONDS, filled, HEARTS, SPADES } from './support.ts';

const CORNER = { x: 0, y: 0 };
const MIDDLE = { x: 0.5, y: 0.5 };

test('a discard lays the staged groups where they were placed', () => {
  const room = filled(['Anna', 'Bea']);
  apply(room, 0, { type: 'start' });
  const game = room.game;
  const player = game?.players[0];
  assert.ok(game && player);
  const run = [card(10, CLUBS), card(11, CLUBS), card(12, CLUBS)];
  const kings = [card(13, SPADES), card(13, HEARTS), card(13, DIAMONDS)];
  player.hand = [...run, ...kings, card(7, HEARTS), card(2, DIAMONDS)];
  game.turn = 0;
  game.phase = 'play';
  const short = structuredClone(room);
  apply(short, 0, { type: 'stage', groups: [{ key: 0, cards: kings, at: CORNER }], live: false });
  assert.throws(() => { apply(short, 0, { type: 'discard', card: card(7, HEARTS) }); }, /40 punti/);
  assert.throws(() => { apply(room, 0, { type: 'stage', groups: [{ key: 0, cards: [card(5, CLUBS)], at: CORNER }], live: false }); }, /non sono in mano/);
  apply(room, 0, { type: 'stage', groups: [{ key: 0, cards: run, at: CORNER }, { key: 1, cards: kings, at: MIDDLE }], live: false });
  apply(room, 0, { type: 'discard', card: card(7, HEARTS) });
  assert.deepEqual([game.melds.length, game.turn, player.hand, game.draft], [2, 1, [card(2, DIAMONDS)], []]);
  assert.deepEqual(game.places, [CORNER, MIDDLE]);
});

test('a card laid on the table is thrown on the pile in a single move', () => {
  const room = filled(['Anna', 'Bea']);
  apply(room, 0, { type: 'start' });
  const { game } = room;
  const player = game?.players[0];
  assert.ok(game && player);
  const loose = card(7, HEARTS);
  player.hand = [loose, card(2, DIAMONDS), card(5, CLUBS)];
  game.turn = 0;
  game.phase = 'play';
  apply(room, 0, { type: 'stage', groups: [{ key: 0, cards: [loose], at: CORNER }], live: false });
  apply(room, 0, { type: 'discard', card: loose });
  assert.deepEqual([game.discard.at(-1), game.turn, game.draft, game.melds], [loose, 1, [], []]);
});
