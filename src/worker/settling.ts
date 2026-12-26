import { changes, START } from '../game/elo.ts';
import { entry } from '../game/errors.ts';
import type { Room } from '../game/room.ts';
import { better, verdict } from '../game/verdict.ts';
import { count } from './accounts.ts';
import type { Board } from './board.ts';
import { decide } from './social/bracket.ts';

interface Rating {
  readonly account: string;
  readonly rating: number;
}

function accountsAt({ seats }: Room<unknown>): string[] {
  return seats.flatMap(({ account, bot }) => (account === null || bot ? [] : [account]));
}

async function rate<G, P, T>({ env: { DB }, kind, room }: Board<G, P, T>, game: G, accounts: readonly string[]): Promise<void> {
  const { results } = await DB.prepare('SELECT account, rating FROM ratings WHERE game = ? AND account IN (SELECT value FROM json_each(?))').bind(kind.name, JSON.stringify(accounts)).all<Rating>();
  const ratings = accounts.map(account => results.find(found => found.account === account)?.rating ?? START);
  const moved = changes(verdict(kind.name, room.seats, kind.rules.winners(game)), room.seats, ratings);
  await DB.batch(accounts.map((account, seat) => DB.prepare(`INSERT INTO ratings (account, game, rating, played) SELECT id, ?1, ?2 + ?3, 1 FROM accounts WHERE id = ?4
    ON CONFLICT (account, game) DO UPDATE SET rating = rating + ?3, played = played + 1`).bind(kind.name, START, entry(moved, seat, 'rating'), account)));
}

async function report<G, P, T>({ env, kind, room }: Board<G, P, T>, game: G, accounts: readonly string[]): Promise<void> {
  if (room.cup === null) return;
  const sides = verdict(kind.name, room.seats, kind.rules.winners(game));
  const [one, other] = [entry(sides, 0, 'side'), entry(sides, 1, 'side')];
  const score = better(one, other, sides);
  if (score === null || score === 0.5) return;
  const [winner, loser] = score === 1 ? [0, 1] : [1, 0];
  await decide({ env, db: env.DB, now: Date.now() }, room.cup, entry(accounts, winner, 'account'), entry(accounts, loser, 'account'));
}

export async function settle<G, P, T>(board: Board<G, P, T>, before: Room<G>): Promise<void> {
  await count(board, before);
  const { kind: { rules }, room } = board;
  const { game } = room;
  if (game === null || !rules.over(game) || before.game === null || rules.over(before.game)) return;
  const accounts = accountsAt(room);
  if (accounts.length < room.seats.length) return;
  try {
    await rate(board, game, accounts);
    await report(board, game, accounts);
  } catch (error) {
    console.error(error);
  }
}
