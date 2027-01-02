import { present } from '../game/errors.ts';
import { GAMES } from '../game/kin.ts';
import type { Room } from '../game/room.ts';
import type { GameName, Tally } from '../game/rules.ts';
import type { Stats } from '../protocol.ts';
import type { Board } from './board.ts';
import { EXPIRED } from './sessions.ts';
import type { Streak } from '../social.ts';
import { dayOf } from './visits.ts';

const DAY = 24 * 60 * 60 * 1000;
const RUN = 'CASE last_day WHEN ?2 THEN days + 1 ELSE 1 END';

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
  'asso-piglia-tutto': { played: 'asso_played', won: 'asso_won', closed: null },
  'tressette-a-perdere': { played: 'perdere_played', won: 'perdere_won', closed: null },
  'scopone-scientifico': { played: 'scopone_played', won: 'scopone_won', closed: null },
  ramino: { played: 'ramino_played', won: 'ramino_won', closed: 'ramino_closed' },
  stoppa: { played: 'stoppa_played', won: 'stoppa_won', closed: null },
  'briscola-in-5': { played: 'chiamata_played', won: 'chiamata_won', closed: null },
  marafone: { played: 'marafone_played', won: 'marafone_won', closed: null },
  bestia: { played: 'bestia_played', won: 'bestia_won', closed: null },
  'ramino-pokerato': { played: 'ramino_pokerato_played', won: 'ramino_pokerato_won', closed: null },
  pinella: { played: 'pinella_played', won: 'pinella_won', closed: null },
  dubito: { played: 'dubito_played', won: 'dubito_won', closed: null },
  cucu: { played: 'cucu_played', won: 'cucu_won', closed: null },
  'sette-e-mezzo': { played: 'sette_played', won: 'sette_won', closed: null },
  'scopa-a-15': { played: 'quindici_played', won: 'quindici_won', closed: null },
  asino: { played: 'asino_played', won: 'asino_won', closed: null },
  'uomo-nero': { played: 'uomo_nero_played', won: 'uomo_nero_won', closed: null },
  'peppa-tencia': { played: 'peppa_played', won: 'peppa_won', closed: null },
  trentuno: { played: 'trentuno_played', won: 'trentuno_won', closed: null },
  zecchinetta: { played: 'zecchinetta_played', won: 'zecchinetta_won', closed: null },
  telesina: { played: 'telesina_played', won: 'telesina_won', closed: null },
  terziglio: { played: 'terziglio_played', won: 'terziglio_won', closed: null },
  'terziglio-bolognese': { played: 'bolognese_played', won: 'bolognese_won', closed: null },
  belote: { played: 'belote_played', won: 'belote_won', closed: null },
  tarocchino: { played: 'tarocchino_played', won: 'tarocchino_won', closed: null },
  machiavelli: { played: 'machiavelli_played', won: 'machiavelli_won', closed: null },
  pinnacola: { played: 'pinnacola_played', won: 'pinnacola_won', closed: null },
  canasta: { played: 'canasta_played', won: 'canasta_won', closed: null },
  'la-fiera': { played: 'fiera_played', won: 'fiera_won', closed: null },
  rubamazzo: { played: 'rubamazzo_played', won: 'rubamazzo_won', closed: null },
  cirulla: { played: 'cirulla_played', won: 'cirulla_won', closed: null },
};

function dayBefore(day: string): string {
  return new Date(Date.parse(day) - DAY).toISOString().slice(0, 10);
}

function written(db: D1Database, game: GameName, tally: Tally): D1PreparedStatement {
  const { played, won, closed } = COLUMNS[game];
  const added = [{ column: played, value: tally.played }, { column: won, value: tally.won }, ...closed === null ? [] : [{ column: closed, value: tally.closed }]];
  return db.prepare(`UPDATE accounts SET ${added.map(({ column }) => `${column} = ${column} + ?`).join(', ')} WHERE id = ?`).bind(...added.map(({ value }) => value), tally.account);
}

export function presentOn(db: D1Database, account: string, now: number): D1PreparedStatement {
  const today = dayOf(now);
  return db.prepare(`UPDATE accounts SET days = ${RUN}, best_days = MAX(best_days, ${RUN}), last_day = ?1 WHERE id = ?3 AND last_day IS NOT ?1`).bind(today, dayBefore(today), account);
}

export async function streakOf(db: D1Database, account: string, now: number): Promise<Streak> {
  const today = dayOf(now);
  const row = await db.prepare('SELECT CASE WHEN last_day >= ? THEN days ELSE 0 END AS days, best_days AS best FROM accounts WHERE id = ?').bind(dayBefore(today), account).first<Streak>();
  return present(row, EXPIRED);
}

export async function enrol(db: D1Database, account: string): Promise<void> {
  await db.prepare('INSERT OR IGNORE INTO accounts (id, version) VALUES (?, ?)').bind(account, Date.now()).run();
}

export async function statsOf(db: D1Database, game: GameName, account: string): Promise<Stats> {
  const { played, won, closed } = COLUMNS[game];
  const row = await db.prepare(`SELECT ${played} AS played, ${won} AS won, ${closed ?? 'NULL'} AS closed FROM accounts WHERE id = ?`).bind(account).first<Stats>();
  return present(row, EXPIRED);
}

export interface Career {
  readonly game: GameName;
  readonly played: number;
  readonly won: number;
}

export async function recordsOf(db: D1Database, account: string): Promise<Career[]> {
  const row = await db.prepare('SELECT * FROM accounts WHERE id = ?').bind(account).first<Readonly<Record<string, number>>>();
  if (row === null) throw new Error('a profile has no account');
  return GAMES.map(game => {
    const { played, won } = COLUMNS[game];
    return { game, played: row[played] ?? 0, won: row[won] ?? 0 };
  });
}

export async function count<G, P, T>({ env, kind, room }: Board<G, P, T>, before: Room<G>): Promise<void> {
  const tallies = kind.rules.tally(before, room);
  if (tallies.length === 0) return;
  try {
    await env.DB.batch(tallies.flatMap(tally => [written(env.DB, kind.name, tally), ...tally.played > 0 && room.seats.some(({ account, covered }) => account === tally.account && !covered) ? [presentOn(env.DB, tally.account, Date.now())] : []]));
  } catch (error) {
    console.error(error);
  }
}
