import assert from 'node:assert/strict';
import test from 'node:test';
import { BRISCOLA } from '../src/briscola/rules.ts';
import { BURRACO_RULES } from '../src/burraco/rules.ts';
import { botPlay } from '../src/game/bots.ts';
import { apply } from '../src/game/command.ts';
import { drafted, handOver, note, record, type Recording, TAKEN_BACK } from '../src/game/recording.ts';
import type { Room } from '../src/game/room.ts';
import type { Rules } from '../src/game/rules.ts';
import { admit } from '../src/game/seats.ts';
import { SCALA40 } from '../src/scala40/rules.ts';
import { SCOPA } from '../src/scopa/rules.ts';
import { TRESSETTE } from '../src/tressette/rules.ts';

function rested<G, P, T>(rules: Rules<G, P, T>, game: G): G {
  return rules.rest(game) === null ? game : rested(rules, rules.proceed(game));
}

function replayed<G, P, T>(rules: Rules<G, P, T>, { start, steps }: Recording<G>): G {
  const past: G[] = [];
  let game = structuredClone(start);
  for (const { seat, by, play } of steps) {
    if (play === TAKEN_BACK) {
      const before = past.pop();
      assert.ok(before);
      game = before;
      continue;
    }
    game = rested(rules, game);
    if (by === 'person') past.push(structuredClone(game));
    game = rules.play(game, seat, play as P);
  }
  return rested(rules, game);
}

function begun<G, P, T>(rules: Rules<G, P, T>): Room<G> {
  const room: Room<G> = { size: 2, quick: true, daily: null, cup: null, past: 0, seats: [], game: null, recording: null };
  admit(room, 'Anna', null, null);
  apply(rules, room, 0, { type: 'bot', level: rules.ponder === null ? 'easy' : 'medium' }, () => true);
  apply(rules, room, 0, { type: 'start' }, () => true);
  return room;
}

function repeats<G, P, T>(rules: Rules<G, P, T>): void {
  let room = begun(rules);
  let back: Room<G> | null = null;
  for (;;) {
    const { game } = room;
    assert.ok(game !== null);
    if (rules.rest(game) !== null) {
      room.game = rules.proceed(game);
      continue;
    }
    const seat = rules.turn(game);
    if (seat === null) break;
    const before = drafted(room);
    const play = botPlay(rules, room, seat);
    apply(rules, room, seat, { type: 'play', play }, () => true);
    note(room, seat, play);
    if (seat !== 0 || back !== null) continue;
    back = before;
    room = { ...before, recording: room.recording };
    note(room, 0, TAKEN_BACK);
  }
  const { recording, game } = room;
  assert.ok(recording !== null && game !== null && back !== null);
  assert.ok(handOver(rules, game));
  assert.deepEqual(recording.steps.slice(0, 40).filter(({ play }) => play === TAKEN_BACK).length, 1);
  assert.deepEqual(replayed(rules, JSON.parse(JSON.stringify(recording)) as Recording<G>), game);
}

test('the cards dealt and the moves are enough to play any hand again, moves taken back included', () => {
  repeats(BRISCOLA);
  repeats(SCOPA);
  repeats(TRESSETTE);
  repeats(SCALA40);
  repeats(BURRACO_RULES);
});

test('a new recording begins only when new cards are dealt', () => {
  const room = begun(SCOPA);
  const { game, recording } = room;
  assert.ok(game !== null && recording !== null);
  record(room, game);
  assert.equal(room.recording, recording);
  apply(SCOPA, room, 0, { type: 'next' }, () => true);
  assert.equal(room.recording, recording);
});
