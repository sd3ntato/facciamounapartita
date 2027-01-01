import assert from 'node:assert/strict';
import test from 'node:test';
import { BRISCOLA } from '../src/briscola/rules.ts';
import { BURRACO_RULES } from '../src/burraco/rules.ts';
import { botPlay } from '../src/game/bots.ts';
import { apply } from '../src/game/command.ts';
import { drafted, handOver, note, record, type Recording, RELINQUISHED, TAKEN_BACK } from '../src/game/recording.ts';
import { lineOf, rewound } from '../src/game/replaying.ts';
import type { Room } from '../src/game/room.ts';
import type { Rules } from '../src/game/rules.ts';
import { admit } from '../src/game/seats.ts';
import type { Play } from '../src/scala40/moves.ts';
import { SCALA40 } from '../src/scala40/rules.ts';
import type { Game } from '../src/scala40/state.ts';
import { SCOPA } from '../src/scopa/rules.ts';
import { TRESSETTE } from '../src/tressette/rules.ts';

function sent<G>(recording: Recording<G>): Recording<G> {
  return JSON.parse(JSON.stringify(recording)) as Recording<G>;
}

function begun<G, P, T>(rules: Rules<G, P, T>): Room<G> {
  const room: Room<G> = { size: 2, quick: true, daily: null, cup: null, past: 0, seats: [], game: null, recording: null, hands: [] };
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
    assert.ok(room.recording);
    assert.deepEqual(rewound(rules, sent(room.recording)), before.game);
    room = { ...before, recording: room.recording };
    note(room, 0, TAKEN_BACK);
  }
  const { recording, game } = room;
  assert.ok(recording !== null && game !== null && back !== null);
  assert.ok(handOver(rules, game));
  assert.deepEqual(recording.steps.slice(0, 40).filter(({ play }) => play === TAKEN_BACK).length, 1);
  assert.deepEqual(lineOf(rules, sent(recording)).end, game);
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
  record(room, game, []);
  assert.equal(room.recording, recording);
  apply(SCOPA, room, 0, { type: 'next' }, () => true);
  assert.equal(room.recording, recording);
  assert.deepEqual(room.hands, []);
});

test('a hand is played again also when a bot takes over from who had just drawn from the pile', () => {
  const room = begun(SCALA40);
  assert.ok(room.game);
  const seat = room.game.turn;
  room.game = SCALA40.play(room.game, seat, { type: 'take' });
  note(room, seat, { type: 'take' });
  const [first] = room.game.players[seat]?.hand ?? [];
  assert.ok(first !== undefined);
  const staged: Play = { type: 'stage', groups: [{ key: 0, cards: [first], at: { x: 0.5, y: 0.5 } }], live: false };
  room.game = SCALA40.play(room.game, seat, staged);
  note(room, seat, staged);
  room.game = SCALA40.relinquish(room.game);
  note(room, seat, RELINQUISHED);
  room.game = SCALA40.play(room.game, seat, { type: 'draw' });
  note(room, seat, { type: 'draw' });
  assert.ok(room.recording);
  assert.deepEqual(lineOf(SCALA40, sent(room.recording)).end, room.game);
});

test('a pile turned over to become the stock is shuffled, and always in the same order', () => {
  const { game } = begun(SCALA40);
  assert.ok(game);
  const pile = game.stock.slice(0, 30);
  const ended = (): Game => ({ ...structuredClone(game), stock: [], discard: [...pile] });
  const [one, two] = [SCALA40.play(ended(), game.turn, { type: 'draw' }), SCALA40.play(ended(), game.turn, { type: 'draw' })];
  assert.deepEqual(one, two);
  assert.notDeepEqual(one.stock, pile.slice(0, 28));
  assert.notDeepEqual(SCALA40.play({ ...ended(), seed: 'other' }, game.turn, { type: 'draw' }).stock, one.stock);
  assert.ok(!JSON.stringify(SCALA40.table(game, 0)).includes(game.seed));
});
