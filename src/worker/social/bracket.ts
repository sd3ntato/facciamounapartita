import { finalOf, type Pairing, type Played, upcoming } from '../../game/bracket.ts';
import { present } from '../../game/errors.ts';
import { token } from '../../game/random.ts';
import type { GameName } from '../../game/rules.ts';
import type { CupState } from '../../social.ts';
import type { Env } from '../env.ts';
import { roomsOf } from '../rooms.ts';

export interface Desk {
  readonly env: Env;
  readonly db: D1Database;
  readonly now: number;
}

interface TieRow extends Omit<Played<string>, 'done'> {
  readonly done: number;
}

interface Named {
  readonly account: string;
  readonly name: string;
}

async function tableFor({ env, db }: Desk, cup: string, game: GameName, one: string, other: string): Promise<string> {
  const { results } = await db.prepare('SELECT account, name FROM profiles WHERE account IN (?, ?)').bind(one, other).all<Named>();
  const guests = [one, other].map(account => present(results.find(found => found.account === account), 'giocatore non trovato'));
  const code = token();
  await roomsOf(env, game).table(code).gather(guests, 2, cup);
  return code;
}

export async function pairUp(desk: Desk, cup: string, game: GameName, pairings: readonly Pairing<string>[], from: CupState): Promise<void> {
  const { db, now } = desk;
  const written = await Promise.all(pairings.map(async ({ round, slot, one, other }) => {
    const code = one === null || other === null ? null : await tableFor(desk, cup, game, one, other);
    return db.prepare(`INSERT OR IGNORE INTO ties (cup, round, slot, one, other, winner, done, code, at) SELECT id, ?, ?, ?, ?, ?, ?, ?, ? FROM cups WHERE id = ? AND state = ?`).bind(round, slot, one, other, code === null ? one ?? other : null, code === null ? 1 : 0, code, now, cup, from);
  }));
  await db.batch([...written, db.prepare("UPDATE cups SET state = 'playing' WHERE id = ? AND state = ?").bind(cup, from)]);
}

export async function advance(desk: Desk, cup: string, game: GameName): Promise<void> {
  const { db } = desk;
  for (;;) {
    const { results } = await db.prepare('SELECT round, slot, one, other, winner, done FROM ties WHERE cup = ?').bind(cup).all<TieRow>();
    const ties = results.map(tie => ({ ...tie, done: tie.done === 1 }));
    const next = upcoming(ties);
    if (next.length === 0) {
      const final = finalOf(ties);
      if (final !== null) await db.prepare("UPDATE cups SET state = 'over', champion = ? WHERE id = ? AND state = 'playing'").bind(final.winner, cup).run();
      return;
    }
    await pairUp(desk, cup, game, next, 'playing');
  }
}

export async function decide(desk: Desk, cup: string, winner: string, loser: string): Promise<boolean> {
  const { db } = desk;
  const { meta } = await db.prepare(`UPDATE ties SET winner = ?1, done = 1 WHERE cup = ?3 AND done = 0 AND ((one = ?1 AND other = ?2) OR (one = ?2 AND other = ?1))
    AND EXISTS (SELECT 1 FROM cups WHERE id = ?3 AND state = 'playing')`).bind(winner, loser, cup).run();
  if (meta.changes === 0) return false;
  const game = await db.prepare('SELECT game FROM cups WHERE id = ?').bind(cup).first<GameName>('game');
  if (game === null) throw new Error(`the cup ${cup} has no game`);
  await advance(desk, cup, game);
  return true;
}
