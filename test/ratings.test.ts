import assert from 'node:assert/strict';
import test from 'node:test';
import { finalOf, firstRound, type Played, upcoming } from '../src/game/bracket.ts';
import { changes } from '../src/game/elo.ts';
import type { Seat } from '../src/game/room.ts';
import { verdict } from '../src/game/verdict.ts';
import type { GameName } from '../src/game/rules.ts';

function seats(covered: readonly boolean[]): Seat[] {
  return covered.map((left, seat) => ({ name: `p${String(seat)}`, token: String(seat), account: String(seat), profile: null, bot: false, level: null, covered: left }));
}

function moved(game: GameName, covered: readonly boolean[], winners: readonly number[], ratings: readonly number[]): number[] {
  const at = seats(covered);
  return changes(verdict(game, at, winners), at, ratings);
}

const EVEN = [1500, 1500, 1500, 1500];
const HERE = [false, false, false, false];

test('the winner takes from the loser, more when the loser was stronger', () => {
  assert.deepEqual(moved('scopa', [false, false], [0], [1500, 1500]), [16, -16]);
  assert.deepEqual(moved('scopa', [false, false], [0], [1300, 1700]), [29, -29]);
  assert.deepEqual(moved('briscola', [false, false], [], [1500, 1500]).map(Math.abs), [0, 0]);
});

test('pairs win together, and in scala 40 each plays alone', () => {
  assert.deepEqual(moved('burraco', HERE, [1, 3], EVEN), [-16, 16, -16, 16]);
  assert.deepEqual(moved('scala40', HERE, [1], EVEN), [-5, 16, -5, -5]);
});

test('whoever leaves the table never gains', () => {
  assert.deepEqual(moved('scopa', [true, false], [0], [1500, 1500]), [-16, 16]);
  assert.deepEqual(moved('scopa', [true, false, false, false], [0, 2], EVEN), [0, -16, 16, -16]);
});

function playedAll(entrants: number): Played<number>[] {
  const ties: Played<number>[] = [];
  let next = firstRound(Array.from({ length: entrants }, (_, index) => index));
  while (next.length > 0) {
    ties.push(...next.map(tie => ({ ...tie, winner: tie.one ?? tie.other, done: true })));
    next = upcoming(ties);
  }
  return ties;
}

test('every bracket ends with one final, and nobody passes twice without playing', () => {
  for (let entrants = 2; entrants <= 32; entrants += 1) {
    const ties = playedAll(entrants);
    assert.equal(ties.filter(({ one, other }) => one !== null && other !== null).length, entrants - 1);
    assert.equal(finalOf(ties)?.winner, 0);
    assert.ok(ties.every(({ round, other }) => round === 1 || other !== null));
  }
});
