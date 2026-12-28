import assert from 'node:assert/strict';
import test from 'node:test';
import type { Room } from '../../src/game/room.ts';
import { type Board, keep } from '../../src/worker/board.ts';
import { holding } from '../../src/worker/holding.ts';
import { emptyRoom } from '../../src/worker/keeping.ts';
import type { Kind } from '../../src/worker/kind.ts';
import { settle } from '../../src/worker/settling.ts';
import { NOON, people, type World, world } from './support.ts';

interface Toy {
  readonly turn: number;
  readonly over: boolean;
}

const RULES = {
  over: ({ over }: Toy) => over, winners: () => [0], turn: ({ turn }: Toy) => turn, rest: () => null, agreed: () => false, tally: () => [],
};
const KIND = { name: 'scopa', rules: RULES } as unknown as Kind<Toy, unknown, unknown>;

function boardIn({ ask }: World): Board<Toy, unknown, unknown> {
  const kept = new Map<string, unknown>();
  const storage = { put: (key: string, value: unknown) => { kept.set(key, value); return Promise.resolve(); }, get: (key: string) => Promise.resolve(kept.get(key)), setAlarm: () => Promise.resolve(), getAlarm: () => Promise.resolve(null) };
  return { room: emptyRoom(4), unsaved: false, kind: KIND, storage, env: ask(null, NOON, {}).env } as unknown as Board<Toy, unknown, unknown>;
}

function table(accounts: readonly (string | null)[], game: Toy, cup: Room<Toy>['cup']): Room<Toy> {
  return { ...emptyRoom(4), cup, game, seats: accounts.map((account, index) => ({ name: `p${String(index)}`, token: '', account, profile: null, bot: false, level: null, covered: false })) };
}

async function played(here: World, before: readonly (string | null)[], after: readonly string[]): Promise<void> {
  const board = boardIn(here);
  await keep(board, table(before, { turn: 0, over: false }, null));
  const last = board.room;
  await keep(board, table(after, { turn: 0, over: true }, null));
  await settle(board, last);
}

async function ratingOf({ db }: World, name: string): Promise<number | null> {
  return db.prepare("SELECT rating FROM ratings WHERE game = 'scopa' AND account = ?").bind(`google-${name}`).first<number>('rating');
}

test('a game counts for the ranking only between who was signed in from its start', async () => {
  const here = await world();
  try {
    await people(here, ['Anna', 'Bea']);
    await played(here, ['google-Anna', null], ['google-Anna', 'google-Bea']);
    assert.equal(await ratingOf(here, 'Anna'), null);
    await played(here, ['google-Anna', 'google-Bea'], ['google-Anna', 'google-Bea']);
    assert.equal(await ratingOf(here, 'Anna'), 1516);
  } finally {
    await here.close();
  }
});

test('the same people count only five times a day, also in four', async () => {
  const here = await world();
  try {
    const names = ['Anna', 'Bea', 'Ciro', 'Dina'];
    await people(here, names);
    const accounts = names.map(name => `google-${name}`);
    for (let game = 0; game < 5; game++) await played(here, accounts, accounts);
    const reached = await ratingOf(here, 'Anna');
    await played(here, accounts, accounts);
    assert.ok(reached !== null && reached > 1500);
    assert.equal(await ratingOf(here, 'Anna'), reached);
  } finally {
    await here.close();
  }
});

test('moving cards without passing the turn does not look like playing', async () => {
  const here = await world();
  try {
    const board = boardIn(here);
    const cup = { id: 'abcd1234', title: 'Coppa', closed: false };
    await keep(board, table(['a', 'b'], { turn: 0, over: false }, cup));
    const { since, account } = await holding(board);
    await new Promise(resolve => { setTimeout(resolve, 5); });
    await keep(board, { ...table(['a', 'b'], { turn: 0, over: false }, cup), past: 1 });
    assert.deepEqual([account, (await holding(board)).since], ['a', since]);
    await keep(board, table(['a', 'b'], { turn: 1, over: false }, cup));
    const passed = await holding(board);
    assert.ok(passed.account === 'b' && passed.since > since);
  } finally {
    await here.close();
  }
});
