import { CHALLENGER, challenged, standing } from '../game/daily.ts';
import { insistDecency } from '../game/decency.ts';
import { entry, present, refuse } from '../game/errors.ts';
import { oneHandDaily } from '../game/kin.ts';
import { bondOf } from '../game/pairing.ts';
import { token } from '../game/random.ts';
import type { GameName } from '../game/rules.ts';
import type { Challenge, Signature } from '../protocol.ts';
import { BEST, type Placed, type Ranking, type Today } from '../ranking.ts';
import type { Daily, Room } from '../game/room.ts';
import { type Board, charge, show } from './board.ts';
import { afford } from './costs.ts';
import type { Env } from './env.ts';
import { Refused } from './requests.ts';
import { identify } from './sessions.ts';
import { dayOf } from './visits.ts';
import { seatOf } from './wire.ts';

const NAMES_LAST = 7 * 24 * 60 * 60 * 1000;
const FARTHEST = 100_000;
const RANKED = 'SELECT r.id, COALESCE(p.name, r.name) AS name, p.avatar, r.own, r.other, r.margin, RANK() OVER (ORDER BY r.margin DESC) AS place, COUNT(*) OVER () AS players FROM results r LEFT JOIN profiles p ON p.account = r.account WHERE r.game = ? AND r.day = ?';

interface Row extends Omit<Placed, 'yours' | 'name'> {
  readonly id: string;
  readonly name: string | null;
  readonly margin: number;
  readonly players: number;
}

async function seedOf(db: D1Database, game: GameName, now: number): Promise<string> {
  const day = dayOf(now);
  await db.batch([
    db.prepare('INSERT OR IGNORE INTO dailies (game, day, seed) VALUES (?, ?, ?)').bind(game, day, token()),
    db.prepare('UPDATE results SET name = NULL, account = NULL WHERE game = ? AND day < ? AND (name IS NOT NULL OR account IS NOT NULL)').bind(game, dayOf(now - NAMES_LAST)),
  ]);
  const found = await db.prepare('SELECT seed FROM dailies WHERE game = ? AND day = ?').bind(game, day).first<{ readonly seed: string }>();
  if (found === null) throw new Error(`the ${game} of ${day} has no seed`);
  return found.seed;
}

export async function challenge<G, P, T>(board: Board<G, P, T>, socket: WebSocket, order: Challenge, address: string): Promise<void> {
  refuse(board.room.seats.length > 0, 'questo tavolo è già occupato');
  const account = await identify(board.env, order);
  await afford(board.env, address);
  const now = Date.now();
  const daily = { id: token(), day: dayOf(now), seed: await seedOf(board.env.DB, board.kind.name, now), shuffles: 0 };
  const draft = challenged(board.kind.rules, { name: order.name, account }, daily, oneHandDaily(board.kind.name, daily.day));
  await charge(board, draft, address);
  board.sockets.seat(socket, entry(draft.seats, CHALLENGER, 'seat').token);
  show(board, null);
}

function namedAmong(rows: readonly Row[], mine: string | null): Placed[] {
  return rows.flatMap(({ id, name, avatar, place, own, other }): Placed[] => (name === null ? [] : [{ place, name, avatar, own, other, yours: id === mine }]));
}

async function bestOf(db: D1Database, game: GameName, day: string): Promise<Placed[]> {
  const { results } = await db.prepare(`WITH ranked AS (${RANKED}) SELECT * FROM ranked WHERE name IS NOT NULL ORDER BY place LIMIT ?`).bind(game, day, BEST).all<Row>();
  return namedAmong(results, null);
}

export async function rankingOf(db: D1Database, game: GameName, { id: own, day }: Pick<Daily, 'id' | 'day'>): Promise<Ranking> {
  const { results } = await db.prepare(`WITH ranked AS (${RANKED}) SELECT * FROM ranked WHERE name IS NOT NULL OR id = ? ORDER BY place, id = ? DESC`).bind(game, day, own, own).all<Row>();
  const mine = results.find(({ id }) => id === own);
  if (mine === undefined) throw new Error('a finished challenge has no result');
  const best = namedAmong(results, own).filter(({ yours }, index) => yours || index < BEST);
  return { day, place: mine.place, players: mine.players, own: mine.own, other: mine.other, margin: mine.margin, name: mine.name, best };
}

async function rank<G, P, T>({ env, kind, room, sockets }: Board<G, P, T>): Promise<void> {
  const { daily, game } = room;
  if (daily === null || game === null || !kind.rules.over(game)) return;
  const { own, other, margin } = standing(kind.rules, bondOf(kind.name), game);
  const { DB } = env;
  await DB.prepare('INSERT OR IGNORE INTO results (id, game, day, at, name, own, other, margin) VALUES (?, ?, ?, ?, NULL, ?, ?, ?)').bind(daily.id, kind.name, daily.day, Date.now(), own, other, margin).run();
  await vouch(DB, daily, entry(room.seats, CHALLENGER, 'seat').account, Date.now());
  sockets.announce(await rankingOf(DB, kind.name, daily));
}

export async function tellRanking<G, P, T>(board: Board<G, P, T>): Promise<void> {
  try {
    await rank(board);
  } catch (error) {
    console.error(error);
  }
}

export async function conclude<G, P, T>(board: Board<G, P, T>, before: Room<G>): Promise<void> {
  if (before.game === null || !board.kind.rules.over(before.game)) await tellRanking(board);
}

export async function vouch(db: D1Database, { id, day }: Pick<Daily, 'id' | 'day'>, account: string | null, now: number): Promise<void> {
  if (account === null || day < dayOf(now - NAMES_LAST)) return;
  await db.prepare('UPDATE OR IGNORE results SET account = ?, name = NULL WHERE id = ? AND account IS NULL AND EXISTS (SELECT 1 FROM profiles WHERE account = ?)').bind(account, id, account).run();
}

export async function sign<G, P, T>(board: Board<G, P, T>, socket: WebSocket, order: Signature, address: string): Promise<void> {
  const { daily, game } = board.room;
  refuse(seatOf(socket, board.room) !== CHALLENGER, 'prima siediti al tavolo');
  const { id } = present(daily, 'questa non è la sfida del giorno');
  refuse(game === null || !board.kind.rules.over(game), 'la partita non è ancora finita');
  const { name } = order;
  insistDecency(name);
  await afford(board.env, address);
  await board.env.DB.prepare('UPDATE results SET name = ?, account = NULL WHERE id = ?').bind(name, id).run();
  await rank(board);
}

function marginOf(text: string | null): number | null {
  if (text === null) return null;
  const margin = Number(text);
  if (text === '' || !Number.isInteger(margin) || Math.abs(margin) > FARTHEST) throw new Refused(400, 'malformed margin');
  return margin;
}

export async function todayOf(request: Request, env: Env, game: GameName): Promise<Today> {
  const margin = marginOf(new URL(request.url).searchParams.get('margin'));
  const day = dayOf(Date.now());
  const found = await env.DB.prepare('SELECT COUNT(*) AS players, COUNT(CASE WHEN margin > ? THEN 1 END) AS ahead FROM results WHERE game = ? AND day = ?').bind(margin ?? 0, game, day).first<{ readonly players: number; readonly ahead: number }>();
  if (found === null) throw new Error('the database did not count the challenges');
  return { day, players: found.players, place: margin === null ? null : found.ahead + 1, best: margin === null ? [] : await bestOf(env.DB, game, day) };
}
