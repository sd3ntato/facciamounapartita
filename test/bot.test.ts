import assert from 'node:assert/strict';
import test from 'node:test';
import { decide } from '../src/bot/decide.ts';
import { apply } from '../src/game/command.ts';
import type { Meld } from '../src/game/meld.ts';
import { tableView } from '../src/game/view.ts';
import type { Play } from '../src/protocol.ts';
import { card, CLUBS, DIAMONDS, filled, HEARTS, JOKER, OTHER_JOKER, playingGame, seated, SPADES, twin } from './support.ts';

const FIVES: Meld = { kind: 'run', suit: HEARTS, start: 5, cards: [card(5, HEARTS), JOKER, card(7, HEARTS)] };

function turn(hand: number[], opened: boolean, melds: Meld[], top: number): Play[] {
  const room = filled(['Anna', 'Bea']);
  const game = playingGame([seated(hand, opened), seated([card(2, CLUBS), card(4, CLUBS), card(9, CLUBS)], true)], [card(3, CLUBS)], [top]);
  room.game = { ...game, phase: 'draw', melds, places: melds.map(() => ({ x: 0.5, y: 0.1 })) };
  const moves: Play[] = [];
  while (room.game.turn === 0 && room.game.outcome === null) {
    const move = decide(tableView(room.game, 0), 0, [1]);
    moves.push(move);
    apply(room, 0, move);
  }
  return moves;
}

test('a bot takes the pile card that lets it open, and leaves the one it cannot use', () => {
  const kings = [card(13, SPADES), card(13, HEARTS)];
  const queens = [card(12, SPADES), card(12, HEARTS), card(12, DIAMONDS)];
  const hand = [...kings, ...queens, card(2, CLUBS), card(8, HEARTS)];
  assert.deepEqual(turn(hand, false, [], card(13, DIAMONDS)).map(move => move.type), ['take', 'stage', 'discard']);
  assert.equal(turn(hand, false, [], card(6, DIAMONDS))[0]?.type, 'draw');
  assert.equal(turn([...kings, card(3, HEARTS), card(3, SPADES)], false, [], card(13, DIAMONDS))[0]?.type, 'draw');
});

test('a bot frees a joker it can lay down again at once, also with the pile card', () => {
  const rest = [card(9, HEARTS), card(10, DIAMONDS)];
  assert.deepEqual(turn([card(6, HEARTS), ...rest], true, [FIVES], card(1, SPADES)).map(move => move.type), ['draw', 'swap', 'attach', 'attach', 'discard']);
  assert.deepEqual(turn([...rest, card(2, DIAMONDS)], true, [FIVES], card(6, HEARTS)).map(move => move.type), ['take', 'swap', 'attach', 'attach', 'discard']);
});

test('a bot never discards a joker while it holds something else to throw away', () => {
  const moves = turn([card(9, SPADES), card(10, SPADES), card(2, DIAMONDS), card(13, HEARTS), JOKER], true, [], OTHER_JOKER);
  assert.deepEqual(moves.at(-1), { type: 'discard', card: card(13, HEARTS) });
});

test('a bot that swaps a joker after staging a group can still end its turn', () => {
  const melds: Meld[] = [
    { kind: 'run', suit: HEARTS, start: 7, cards: [card(7, HEARTS), card(8, HEARTS), JOKER] },
    { kind: 'run', suit: SPADES, start: 7, cards: [card(7, SPADES), card(8, SPADES), card(9, SPADES), OTHER_JOKER] },
  ];
  const hand = [card(12, HEARTS), card(9, DIAMONDS), card(11, SPADES), card(6, SPADES), card(10, SPADES), 106, card(7, DIAMONDS), 107, card(10, DIAMONDS), card(11, HEARTS)];
  assert.equal(turn(hand, true, melds, twin(11, SPADES)).at(-1)?.type, 'discard');
});

test('a bot does not throw away the card that frees a joker for the next player', () => {
  const moves = turn([card(6, HEARTS), card(2, CLUBS), card(3, DIAMONDS)], false, [FIVES], card(13, DIAMONDS));
  assert.deepEqual(moves.map(move => move.type), ['draw', 'discard']);
  assert.notDeepEqual(moves.at(-1), { type: 'discard', card: card(6, HEARTS) });
});
