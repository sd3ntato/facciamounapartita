import type { Room } from '../game/room.ts';
import type { GameName, Tally } from '../game/rules.ts';
import type { Stats } from '../protocol.ts';
import type { Board } from './board.ts';

const READ: Readonly<Record<GameName, string>> = {
  scala40: 'SELECT played, won, closed FROM accounts WHERE id = ?',
  briscola: 'SELECT briscola_played AS played, briscola_won AS won, NULL AS closed FROM accounts WHERE id = ?',
  scopa: 'SELECT scopa_played AS played, scopa_won AS won, NULL AS closed FROM accounts WHERE id = ?',
  burraco: 'SELECT burraco_played AS played, burraco_won AS won, NULL AS closed FROM accounts WHERE id = ?',
};

function written(db: D1Database, game: GameName, { account, played, won, closed }: Tally): D1PreparedStatement {
  switch (game) {
    case 'scala40': return db.prepare('UPDATE accounts SET played = played + ?, won = won + ?, closed = closed + ? WHERE id = ?').bind(played, won, closed, account);
    case 'briscola': return db.prepare('UPDATE accounts SET briscola_played = briscola_played + ?, briscola_won = briscola_won + ? WHERE id = ?').bind(played, won, account);
    case 'scopa': return db.prepare('UPDATE accounts SET scopa_played = scopa_played + ?, scopa_won = scopa_won + ? WHERE id = ?').bind(played, won, account);
    case 'burraco': return db.prepare('UPDATE accounts SET burraco_played = burraco_played + ?, burraco_won = burraco_won + ? WHERE id = ?').bind(played, won, account);
  }
}

export async function enrol(db: D1Database, account: string): Promise<void> {
  await db.prepare('INSERT OR IGNORE INTO accounts (id) VALUES (?)').bind(account).run();
}

export async function statsOf(db: D1Database, game: GameName, account: string): Promise<Stats> {
  const row = await db.prepare(READ[game]).bind(account).first<Stats>();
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
