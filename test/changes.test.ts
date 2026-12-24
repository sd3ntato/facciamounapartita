import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newGame } from '../src/briscola/deal.ts';
import { decide } from '../src/briscola/decide.ts';
import { collect, perform } from '../src/briscola/play.ts';
import type { Game } from '../src/briscola/state.ts';
import { type TableView, tableView } from '../src/briscola/table.ts';
import { changes, dealt } from '../src/client/trick/changes.ts';
import { closing } from '../src/client/closing.ts';
import { shuffled } from '../src/game/random.ts';

function step(game: Game): Game {
  const next = structuredClone(game);
  return next.phase === 'taken' ? collect(next) : perform(next, next.turn, decide(tableView(next, next.turn), next.turn));
}

const look = ({ phase, turn }: TableView): { readonly turn: number | null } => ({ turn: phase === 'play' ? turn : null });

function seen(game: Game): TableView {
  return tableView(game, 0);
}

test('a thrown card, then who takes and who draws, are told one step at a time', () => {
  const start = newGame(2, shuffled);
  const led = step(start);
  assert.deepEqual(changes(seen(start), seen(led)), { thrown: led.trick, taker: null, drawn: [] });
  const full = step(led);
  assert.deepEqual(changes(seen(led), seen(full)).thrown, full.trick.slice(1));
  const collected = step(full);
  const { taker, thrown, drawn } = changes(seen(full), seen(collected));
  assert.deepEqual([taker, thrown, drawn], [collected.turn, [], [collected.turn, 1 - collected.turn]]);
  assert.deepEqual(changes(null, seen(led)), { thrown: [], taker: null, drawn: [] });
});

test('the turn sounds when it becomes mine again and the end once', () => {
  const start = newGame(2, shuffled);
  const led = step(start);
  assert.deepEqual([closing(look, null, seen(start), 0), closing(look, seen(start), seen(led), 0), closing(look, seen(start), seen(led), 1)], [['turn'], [], ['turn']]);
  let game = start;
  let before = start;
  while (game.phase !== 'over') [before, game] = [game, step(game)];
  assert.deepEqual([closing(look, seen(before), seen(game), 0), closing(look, seen(game), seen(game), 0)], [['end'], []]);
  assert.deepEqual(changes(seen(before), seen(game)).drawn, []);
});

test('cards are dealt at the start and at a rematch, not on a repaint or later on', () => {
  const start = newGame(2, shuffled);
  const finished: TableView = { ...seen(start), phase: 'over', outcome: { points: [70, 50], winners: [0] } };
  assert.deepEqual([dealt(null, seen(start)), dealt(finished, seen(start)), dealt(seen(start), seen(start)), dealt(null, seen(step(start))), dealt(null, null)], [true, true, false, false, false]);
});
