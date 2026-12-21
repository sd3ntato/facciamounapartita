import type { Room } from '../game/room.ts';
import { type Tally, tally } from '../game/tally.ts';
import type { Stats } from '../protocol.ts';

export async function enrol(db: D1Database, account: string): Promise<void> {
  await db.prepare('INSERT OR IGNORE INTO accounts (id) VALUES (?)').bind(account).run();
}

export async function statsOf(db: D1Database, account: string): Promise<Stats> {
  const row = await db.prepare('SELECT played, won, closed FROM accounts WHERE id = ?').bind(account).first<Stats>();
  if (row === null) throw new Error('a signed account has no row');
  return { played: row.played, won: row.won, closed: row.closed };
}

export async function record(db: D1Database, tallies: readonly Tally[]): Promise<void> {
  if (tallies.length === 0) return;
  const update = db.prepare('UPDATE accounts SET played = played + ?, won = won + ?, closed = closed + ? WHERE id = ?');
  await db.batch(tallies.map(entry => update.bind(entry.played, entry.won, entry.closed, entry.account)));
}

export async function count(db: D1Database, before: Room, after: Room): Promise<void> {
  try {
    await record(db, tally(before, after));
  } catch (error) {
    console.error(error);
  }
}
