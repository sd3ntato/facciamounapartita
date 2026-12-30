import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import type { Play } from '../../src/briscola/moves.ts';
import type { Game } from '../../src/briscola/state.ts';
import type { TableView } from '../../src/briscola/table.ts';
import { apply } from '../../src/game/command.ts';
import type { RoomCup } from '../../src/game/room.ts';
import { admit } from '../../src/game/seats.ts';
import { type Board, keep } from '../../src/worker/board.ts';
import { BRISCOLA_KIND } from '../../src/worker/briscola.ts';
import { emptyRoom, load } from '../../src/worker/keeping.ts';
import { resumed } from '../../src/worker/pace.ts';
import { Turns } from '../../src/worker/turns.ts';
import { woken } from '../../src/worker/waking.ts';

const { rules } = BRISCOLA_KIND;
const CUP: RoomCup = { id: 'abcd1234', title: 'Coppa', closed: false };

interface Seen {
  puts: number;
  alarms: number;
  cleared: boolean;
  allowed: boolean;
}

interface Playing {
  readonly board: Board<Game, Play, TableView>;
  readonly turns: Turns<Game, Play, TableView>;
  readonly seen: Seen;
}

async function table(): Promise<Playing> {
  const seen: Seen = { puts: 0, alarms: 0, cleared: false, allowed: true };
  const kept = new Map<string, unknown>();
  let alarm: number | null = null;
  const storage = {
    get: (key: string) => Promise.resolve(structuredClone(kept.get(key))),
    put: (key: string, value: unknown) => { seen.puts += 1; kept.set(key, structuredClone(value)); return Promise.resolve(); },
    getAlarm: () => Promise.resolve(alarm),
    setAlarm: (at: number) => { seen.alarms += 1; alarm = at; return Promise.resolve(); },
    deleteAll: () => { seen.cleared = true; kept.clear(); return Promise.resolve(); },
  };
  const statement = { bind: () => statement, run: () => Promise.resolve(), all: () => Promise.resolve({ results: [] }), first: () => Promise.resolve(null) };
  const env = { MOVES: { limit: () => Promise.resolve({ success: seen.allowed }) }, DB: { prepare: () => statement, batch: () => Promise.resolve([]) } };
  const sockets = { someone: () => '1.1.1.1', broadcast: () => undefined, closeAll: () => undefined };
  const board = { room: emptyRoom(4), unsaved: false, kind: BRISCOLA_KIND, storage, sockets, env } as unknown as Board<Game, Play, TableView>;
  const room = emptyRoom<Game>(4);
  admit(room, 'Anna', null, null);
  apply(rules, room, 0, { type: 'bot', level: 'easy' }, () => true);
  apply(rules, room, 0, { type: 'start' }, () => true);
  assert.ok(room.game);
  room.game.turn = 0;
  await keep(board, room);
  return { board, turns: new Turns(board), seen };
}

function gameOf({ board }: Playing): Game {
  assert.ok(board.room.game);
  return board.room.game;
}

function throws({ board, turns }: Playing, seat: number): Promise<void> {
  return turns.take(async () => {
    const draft = structuredClone(board.room);
    assert.ok(draft.game);
    const [card] = draft.game.players[seat]?.hand ?? [];
    assert.ok(card !== undefined);
    draft.game = rules.play(draft.game, seat, { type: 'throw', card });
    await keep(board, draft);
  });
}

async function wait(context: TestContext, time: number): Promise<void> {
  context.mock.timers.tick(time);
  await new Promise(resolve => { setImmediate(resolve); });
}

test('the bot answers and the trick is taken without touching the alarm, and writing once', async context => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const playing = await table();
  await throws(playing, 0);
  const { puts, alarms } = playing.seen;
  await wait(context, 899);
  assert.equal(gameOf(playing).trick.length, 1);
  await wait(context, 1);
  assert.equal(gameOf(playing).phase, 'taken');
  await wait(context, rules.rest(gameOf(playing)) ?? NaN);
  assert.deepEqual([gameOf(playing).phase, gameOf(playing).trick.length], ['play', 0]);
  assert.deepEqual([playing.seen.puts, playing.seen.alarms], [puts + 1, alarms]);
});

test('a rest that begins while the bot is thinking lasts as long as any other', async context => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const playing = await table();
  await throws(playing, 0);
  await wait(context, 800);
  await throws(playing, 1);
  const rest = rules.rest(gameOf(playing)) ?? NaN;
  await wait(context, rest - 1);
  assert.equal(gameOf(playing).phase, 'taken');
  await wait(context, 1);
  assert.equal(gameOf(playing).phase, 'play');
});

test('a table loaded again while a trick rests is where it would have been', async context => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const playing = await table();
  await throws(playing, 0);
  await wait(context, 900);
  const again = resumed(rules, await load<Game>(playing.board.storage, 4));
  await wait(context, 5000);
  assert.deepEqual(again.game, gameOf(playing));
  const cup = { ...await load<Game>(playing.board.storage, 4), cup: CUP };
  assert.equal(resumed(rules, cup), cup);
});

test('a table loaded again while the bot is thinking lets it play', async context => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const playing = await table();
  await throws(playing, 0);
  const board = { ...playing.board, room: resumed(rules, await load<Game>(playing.board.storage, 4)) };
  new Turns(board).wind();
  await wait(context, 900);
  assert.equal(board.room.game?.phase, 'taken');
});

test('a bot out of moves for this minute tries again, one that fails waits for the next message', async context => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const playing = await table();
  playing.seen.allowed = false;
  await throws(playing, 0);
  await wait(context, 900);
  assert.equal(gameOf(playing).trick.length, 1);
  playing.seen.allowed = true;
  const failed = context.mock.method(console, 'error', () => undefined);
  const put = context.mock.method(playing.board.storage, 'put', () => Promise.reject(new Error('no storage')));
  await wait(context, 900);
  await wait(context, 5000);
  assert.deepEqual([failed.mock.callCount(), gameOf(playing).trick.length], [1, 1]);
  put.mock.restore();
  await playing.turns.take(() => Promise.resolve());
  await wait(context, 900);
  assert.equal(gameOf(playing).phase, 'taken');
});

test('nothing is played after the turn goes back to a person', async context => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const playing = await table();
  const before = playing.board.room;
  await throws(playing, 0);
  await playing.turns.take(() => keep(playing.board, before));
  await wait(context, 5000);
  assert.deepEqual(gameOf(playing), before.game);
});

test('the alarm clears a table left alone, not one where a bot has still to play', async context => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const playing = await table();
  await throws(playing, 0);
  context.mock.method(playing.board.storage, 'getAlarm', () => Promise.resolve(null));
  await woken(playing.board);
  assert.equal(playing.seen.cleared, false);
  playing.board.room = { ...playing.board.room, game: null };
  await woken(playing.board);
  assert.equal(playing.seen.cleared, true);
});
