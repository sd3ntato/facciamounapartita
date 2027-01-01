import assert from 'node:assert/strict';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { botPlay } from '../../src/game/bots.ts';
import { apply } from '../../src/game/command.ts';
import { drafted, note } from '../../src/game/recording.ts';
import { lineOf } from '../../src/game/replaying.ts';
import { admit } from '../../src/game/seats.ts';
import { archive, file, filed } from '../../src/worker/archive.ts';
import type { Board } from '../../src/worker/board.ts';
import { emptyRoom } from '../../src/worker/keeping.ts';
import { SCOPA_KIND } from '../../src/worker/scopa.ts';
import type { Play } from '../../src/scopa/moves.ts';
import type { Game } from '../../src/scopa/state.ts';
import type { TableView } from '../../src/scopa/table.ts';
import { NOON, type World, world } from './support.ts';

interface Kept {
  readonly game: string;
  readonly people: number;
  readonly bots: string;
  readonly ended: number;
  readonly won: number | null;
  readonly data: readonly number[];
}

function seated({ ask }: World): Board<Game, Play, TableView> {
  const board = { room: emptyRoom<Game>(4), kind: SCOPA_KIND, env: ask(null, NOON, {}).env } as unknown as Board<Game, Play, TableView>;
  const { room } = board;
  room.quick = true;
  admit(room, 'Anna', 'google-Anna', null);
  apply(SCOPA_KIND.rules, room, 0, { type: 'bot', level: 'medium' }, () => true);
  apply(SCOPA_KIND.rules, room, 0, { type: 'start' }, () => true);
  return board;
}

async function advance(board: Board<Game, Play, TableView>): Promise<void> {
  const { rules } = board.kind;
  const before = board.room;
  assert.ok(before.game !== null);
  board.room = drafted(before);
  const seat = rules.turn(before.game);
  if (seat === null) board.room.game = rules.proceed(drafted(before).game ?? before.game);
  else {
    const play = botPlay(rules, before, seat);
    apply(rules, board.room, seat, { type: 'play', play }, () => true);
    note(board.room, seat, play);
  }
  await archive(board, before);
}

test('a finished hand is kept once, without names, and one left halfway when its table is cleared', async () => {
  const here = await world();
  try {
    const kept = async (): Promise<Kept[]> => (await here.db.prepare('SELECT game, people, bots, ended, won, data FROM hands ORDER BY rowid').all<Kept>()).results;
    const board = seated(here);
    while (board.room.game?.phase !== 'over') await advance(board);
    await file(board);
    const [whole, ...others] = await kept();
    assert.ok(whole);
    const saved = gunzipSync(Uint8Array.from(whole.data)).toString();
    assert.equal(others.length, 0);
    assert.deepEqual([whole.game, whole.people, whole.bots, whole.ended], ['scopa', 1, 'medium', 1]);
    assert.ok(!saved.includes('Anna') && !saved.includes('token') && saved.includes('steps'));
    const untouched = seated(here);
    await file(untouched);
    assert.equal((await kept()).length, 1);
    while (untouched.room.recording?.steps.some(({ by }) => by === 'person') !== true) await advance(untouched);
    await file(untouched);
    assert.deepEqual((await kept()).map(({ ended }) => ended), [1, 0]);
    assert.equal((await kept())[1]?.won, null);
  } finally {
    await here.close();
  }
});

test('the earlier hands of a match are found again in order, and a new match forgets them', async () => {
  const here = await world();
  try {
    const board = seated(here);
    const { rules } = board.kind;
    Object.assign(board.room, { quick: false, game: null });
    apply(rules, board.room, 0, { type: 'start' }, () => true);
    while (board.room.game?.phase !== 'over') {
      if (board.room.game?.phase === 'scored') apply(rules, board.room, 0, { type: 'next' }, () => true);
      else await advance(board);
    }
    const { hands } = board.room;
    assert.ok(hands.length > 0);
    const found = await filed<Game>(here.db, hands);
    assert.deepEqual(found.map(({ id }) => id), hands);
    for (const recording of found) assert.equal(lineOf(rules, recording).end.phase, 'scored');
    apply(rules, board.room, 0, { type: 'next' }, () => true);
    assert.deepEqual(board.room.hands, []);
  } finally {
    await here.close();
  }
});
