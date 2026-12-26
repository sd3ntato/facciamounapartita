import { changes, START } from '../game/elo.ts';
import { entry } from '../game/errors.ts';
import type { Room } from '../game/room.ts';
import type { GameName } from '../game/rules.ts';
import { better, type Side, verdict } from '../game/verdict.ts';
import { DUELS_A_DAY } from '../social.ts';
import { count } from './accounts.ts';
import { type Board, signedAtStart } from './board.ts';
import type { Env } from './env.ts';
import { decide } from './social/bracket.ts';

const DAY = 24 * 60 * 60 * 1000;

interface Rating {
  readonly account: string;
  readonly rating: number;
}

function accountsAt({ seats }: Room<unknown>): string[] {
  return seats.flatMap(({ account, bot }) => (account === null || bot ? [] : [account]));
}

async function fresh({ DB }: Env, game: GameName, accounts: readonly string[], sides: readonly Side[]): Promise<boolean> {
  const now = Date.now();
  const pairs = accounts.flatMap((one, index) => accounts.slice(index + 1).map(other => ({ one, other })));
  const score = accounts.length === 2 ? better(entry(sides, 0, 'side'), entry(sides, 1, 'side'), sides) : null;
  const winner = score === 1 ? accounts[0] : score === 0 ? accounts[1] : null;
  const before = await DB.batch<{ readonly played: number }>(pairs.map(({ one, other }) => DB.prepare('SELECT COUNT(*) AS played FROM duels WHERE ((one = ?1 AND other = ?2) OR (one = ?2 AND other = ?1)) AND at > ?3').bind(one, other, now - DAY)));
  await DB.batch(pairs.map(({ one, other }) => DB.prepare('INSERT INTO duels (at, game, one, other, seats, winner) SELECT ?1, ?2, ?3, ?4, ?5, ?6 WHERE (SELECT COUNT(*) FROM accounts WHERE id IN (?3, ?4)) = 2').bind(now, game, one, other, accounts.length, winner ?? null)));
  return before.every(({ results: [row] }) => row !== undefined && row.played < DUELS_A_DAY);
}

async function rate<G, P, T>({ env, kind, room }: Board<G, P, T>, game: G, accounts: readonly string[]): Promise<void> {
  const sides = verdict(kind.name, room.seats, kind.rules.winners(game));
  if (!await fresh(env, kind.name, accounts, sides)) return;
  const { DB } = env;
  const { results } = await DB.prepare('SELECT account, rating FROM ratings WHERE game = ? AND account IN (SELECT value FROM json_each(?))').bind(kind.name, JSON.stringify(accounts)).all<Rating>();
  const ratings = accounts.map(account => results.find(found => found.account === account)?.rating ?? START);
  const moved = changes(sides, room.seats, ratings);
  await DB.batch(accounts.map((account, seat) => DB.prepare(`INSERT INTO ratings (account, game, rating, played) SELECT id, ?1, ?2 + ?3, 1 FROM accounts WHERE id = ?4
    ON CONFLICT (account, game) DO UPDATE SET rating = rating + ?3, played = played + 1`).bind(kind.name, START, entry(moved, seat, 'rating'), account)));
}

export async function reportCup<G, P, T>({ env, kind, room: { cup, game, seats } }: Board<G, P, T>): Promise<void> {
  if (cup === null || game === null || !kind.rules.over(game)) return;
  const sides = verdict(kind.name, seats, kind.rules.winners(game));
  const score = better(entry(sides, 0, 'side'), entry(sides, 1, 'side'), sides);
  if (score === null || score === 0.5) return;
  const [winner, loser] = (score === 1 ? [0, 1] : [1, 0]).map(seat => entry(seats, seat, 'seat').account);
  if (winner === null || winner === undefined || loser === null || loser === undefined) return;
  try {
    await decide({ env, db: env.DB, now: Date.now() }, cup.id, winner, loser);
  } catch (error) {
    console.error(error);
  }
}

export async function settle<G, P, T>(board: Board<G, P, T>, before: Room<G>): Promise<void> {
  await count(board, before);
  const { kind: { rules }, room } = board;
  const { game } = room;
  if (game === null || !rules.over(game) || before.game === null || rules.over(before.game)) return;
  const accounts = accountsAt(room);
  await reportCup(board);
  if (accounts.length < room.seats.length || !await signedAtStart(board, accounts)) return;
  try {
    await rate(board, game, accounts);
  } catch (error) {
    console.error(error);
  }
}
