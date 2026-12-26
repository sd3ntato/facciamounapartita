import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { getPlatformProxy } from 'wrangler';
import type { Env } from '../../src/worker/env.ts';
import type { Holding } from '../../src/worker/holding.ts';
import type { Ask } from '../../src/worker/social/asking.ts';
import { saveProfile } from '../../src/worker/social/profiles.ts';
import { AVATARS } from '../../src/social.ts';

const MIGRATIONS = join(import.meta.dirname, '../../migrations');
const CONFIG = join(import.meta.dirname, 'wrangler.json');
export const NOON = Date.UTC(2027, 0, 10, 12);

export interface World {
  readonly db: D1Database;
  readonly gathered: readonly string[][];
  readonly concluded: readonly string[];
  readonly await: (name: string | null, since: number) => void;
  readonly ask: (account: string | null, now: number, body: Readonly<Record<string, unknown>>) => Ask;
  readonly close: () => Promise<void>;
}

async function migrated(db: D1Database): Promise<void> {
  for (const file of (await readdir(MIGRATIONS)).sort()) {
    const statements = (await readFile(join(MIGRATIONS, file), 'utf8')).split(';').map(statement => statement.trim()).filter(statement => statement !== '');
    await db.batch(statements.map(statement => db.prepare(statement)));
  }
}

export async function world(): Promise<World> {
  const { env: { DB: db }, dispose } = await getPlatformProxy<Pick<Env, 'DB'>>({ configPath: CONFIG, persist: false });
  await migrated(db);
  const gathered: string[][] = [];
  const concluded: string[] = [];
  let held: Holding = { account: null, since: 0 };
  const tables = { getByName: (code: string) => ({ holding: () => Promise.resolve(held), conclude: () => { concluded.push(code); return Promise.resolve(); }, gather: (guests: readonly { readonly name: string }[]) => {
    gathered.push(guests.map(({ name }) => name));
    return Promise.resolve([]);
  } }) };
  const env = { DB: db, SESSION_SECRET: 'a secret long enough for the tests', COMMUNITY: { limit: () => Promise.resolve({ success: true }) }, SCOPA_TABLES: tables, BRISCOLA_TABLES: tables } as unknown as Env;
  return { db, gathered, concluded, await: (name, since) => { held = { account: name === null ? null : `google-${name}`, since }; }, ask: (account, now, body) => ({ env, db, now, account, caller: '203.0.113.7', body }), close: dispose };
}

export async function people({ db, ask }: World, names: readonly string[]): Promise<void> {
  for (const name of names) {
    await db.prepare('INSERT INTO accounts (id) VALUES (?)').bind(`google-${name}`).run();
    await saveProfile(ask(`google-${name}`, NOON, { name, avatar: AVATARS[0] }));
  }
}
