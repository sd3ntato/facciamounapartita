import assert from 'node:assert/strict';
import test from 'node:test';
import { cues } from '../src/client/laying/cues.ts';
import { draw } from '../src/scala40/draw.ts';
import { discard } from '../src/scala40/discard.ts';
import type { Game } from '../src/scala40/state.ts';
import type { Suit } from '../src/game/french.ts';
import { tableView } from '../src/scala40/table.ts';
import type { TableView } from '../src/scala40/table.ts';
import { card, CLUBS, HEARTS, playingGame, seated, SPADES, type View } from './support.ts';

function seen(game: Game, you: number): View {
  return { you, size: 2, quick: false, daily: null, cup: null, past: 0, seats: [], table: tableView(game, you) };
}

function start(): Game {
  const hand = (suit: Suit): number[] => [2, 5, 9, 12].map(rank => card(rank, suit));
  return { ...playingGame([seated(hand(CLUBS), false), seated(hand(HEARTS), false)], [card(5, SPADES), card(6, SPADES)], [card(7, HEARTS)]), phase: 'draw' };
}

test('drawing, discarding and a new turn each have their sound', () => {
  const before = start();
  const drawn = structuredClone(before);
  draw(drawn, 0);
  assert.deepEqual(cues(seen(before, 1), seen(drawn, 1)), ['draw']);
  const passed = structuredClone(drawn);
  discard(passed, 0, card(2, CLUBS));
  assert.deepEqual(cues(seen(drawn, 1), seen(passed, 1)), ['discard', 'turn']);
  assert.deepEqual(cues(seen(drawn, 0), seen(passed, 0)), ['discard']);
  assert.deepEqual(cues({ you: 0, size: 2, quick: false, daily: null, cup: null, past: 0, seats: [], table: null }, seen(before, 0)), ['turn']);
  assert.deepEqual(cues({ you: 1, size: 2, quick: false, daily: null, cup: null, past: 0, seats: [], table: null }, seen(before, 1)), []);
});

test('closing a hand ends it, and the first view or a repaint is silent', () => {
  const before = { ...start(), phase: 'play' as const, players: [seated([card(2, CLUBS)], true), seated([card(9, HEARTS)], false)] };
  const closed = structuredClone(before);
  discard(closed, 0, card(2, CLUBS));
  assert.deepEqual(cues(seen(before, 1), seen(closed, 1)), ['discard', 'end']);
  assert.deepEqual(cues(null, seen(before, 1)), []);
  assert.deepEqual(cues(seen(before, 1), seen(before, 1)), []);
});

test('cards go down with a sound when they are staged, not again when the turn ends', () => {
  const drawn = structuredClone(start());
  draw(drawn, 0);
  const table = tableView(drawn, 1);
  const cards = [card(9, CLUBS), card(9, SPADES), card(9, HEARTS)];
  const staged: TableView = { ...table, draft: [{ key: 0, cards, at: { x: 0.5, y: 0.8 } }] };
  const view = (shown: TableView): View => ({ you: 1, size: 2, quick: false, daily: null, cup: null, past: 0, seats: [], table: shown });
  assert.deepEqual(cues(view(table), view(staged)), ['meld']);
  const committed: TableView = { ...staged, phase: 'draw', turn: 1, draft: [], melds: [{ kind: 'set', rank: 9, cards }], discard: card(12, CLUBS) };
  assert.deepEqual(cues(view(staged), view(committed)), ['discard', 'turn']);
});

test('putting back a card taken from the pile is silent', () => {
  const table = tableView(start(), 0);
  const taken = { ...table, phase: 'play' as const, discard: null, taken: card(7, HEARTS) };
  const back = { ...table, phase: 'draw' as const };
  for (const you of [0, 1]) assert.deepEqual(cues({ you, size: 2, quick: false, daily: null, cup: null, past: 0, seats: [], table: taken }, { you, size: 2, quick: false, daily: null, cup: null, past: 0, seats: [], table: back }), []);
});
