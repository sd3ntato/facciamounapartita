import type { Room } from '../game/room.ts';
import type { GameName, Tally } from '../game/rules.ts';
import type { Stats } from '../protocol.ts';
import type { Board } from './board.ts';

interface Columns {
  readonly played: string;
  readonly won: string;
  readonly closed: string | null;
}

const COLUMNS: Readonly<Record<GameName, Columns>> = {
  scala40: { played: 'played', won: 'won', closed: 'closed' },
  briscola: { played: 'briscola_played', won: 'briscola_won', closed: null },
  scopa: { played: 'scopa_played', won: 'scopa_won', closed: null },
  burraco: { played: 'burraco_played', won: 'burraco_won', closed: null },
  tressette: { played: 'tressette_played', won: 'tressette_won', closed: null },
};

function written(db: D1Database, game: GameName, tally: Tally): D1PreparedStatement {
  const { played, won, closed } = COLUMNS[game];
  const added = [{ column: played, value: tally.played }, { column: won, value: tally.won }, ...closed === null ? [] : [{ column: closed, value: tally.closed }]];
  return db.prepare(`UPDATE accounts SET ${added.map(({ column }) => `${column} = ${column} + ?`).join(', ')} WHERE id = ?`).bind(...added.map(({ value }) => value), tally.account);
}

export async function enrol(db: D1Database, account: string): Promise<void> {
  await db.prepare('INSERT OR IGNORE INTO accounts (id) VALUES (?)').bind(account).run();
}

export async function statsOf(db: D1Database, game: GameName, account: string): Promise<Stats> {
  const { played, won, closed } = COLUMNS[game];
  const row = await db.prepare(`SELECT ${played} AS played, ${won} AS won, ${closed ?? 'NULL'} AS closed FROM accounts WHERE id = ?`).bind(account).first<Stats>();
  if (row === null) throw new Error('a signed account has no row');
  return { played: row.played, won: row.won, closed: row.closed };
}

export async function count<G, P, T>({ env, kind, room }: Board<G, P, T>, before: Room<G>): Promise<void> {
  const tallies = kind.rules.tally(before, room);
  if (tallies.length === 0) return;
  try {
    await env.DB.batch(tallies.map(tally => written(env.DB, kind.name, tally)));
  } catch (error) {
    console.error(error);
  }
}
