import { finalOf, type Pairing, type Played, upcoming } from '../../game/bracket.ts';
import { present } from '../../game/errors.ts';
import { token } from '../../game/random.ts';
import type { GameName } from '../../game/rules.ts';
import type { CupState } from '../../social.ts';
import type { Env } from '../env.ts';
import { roomsOf } from '../rooms.ts';
import { cupNotice, notice } from './notices.ts';

export interface Desk {
  readonly env: Env;
  readonly db: D1Database;
  readonly now: number;
}

export interface Cup {
  readonly id: string;
  readonly title: string;
  readonly game: GameName;
}

interface TieRow extends Omit<Played<string>, 'done'> {
  readonly done: number;
}

interface Named {
  readonly account: string;
  readonly name: string;
}

async function tableFor({ env, db }: Desk, cup: Cup, one: string, other: string): Promise<string> {
  const { results } = await db.prepare('SELECT account, name FROM profiles WHERE account IN (?, ?)').bind(one, other).all<Named>();
  const guests = [one, other].map(account => present(results.find(found => found.account === account), 'giocatore non trovato'));
  const code = token();
  await roomsOf(env, cup.game).table(code).gather(guests, 2, { id: cup.id, title: cup.title });
  return code;
}

export async function pairUp(desk: Desk, cup: Cup, pairings: readonly Pairing<string>[], from: CupState): Promise<void> {
  const { db, now } = desk;
  const written = await Promise.all(pairings.map(async ({ round, slot, one, other }) => {
    const code = one === null || other === null ? null : await tableFor(desk, cup, one, other);
    return db.prepare(`INSERT OR IGNORE INTO ties (cup, round, slot, one, other, winner, done, code, at) SELECT id, ?, ?, ?, ?, ?, ?, ?, ? FROM cups WHERE id = ? AND state = ?`).bind(round, slot, one, other, code === null ? one ?? other : null, code === null ? 1 : 0, code, now, cup.id, from);
  }));
  const called = pairings.flatMap(({ one, other }) => (one === null || other === null ? [] : [{ account: one, who: other }, { account: other, who: one }]));
  const told = called.map(({ account, who }) => notice(db, now, { account, kind: 'turn', who, post: null, cup: cup.id, game: cup.game }));
  await db.batch([...written, ...told, db.prepare("UPDATE cups SET state = 'playing' WHERE id = ? AND state = ?").bind(cup.id, from)]);
}

export async function advance(desk: Desk, cup: Cup): Promise<void> {
  const { db, now } = desk;
  for (;;) {
    const { results } = await db.prepare('SELECT round, slot, one, other, winner, done FROM ties WHERE cup = ?').bind(cup.id).all<TieRow>();
    const ties = results.map(tie => ({ ...tie, done: tie.done === 1 }));
    const next = upcoming(ties);
    if (next.length === 0) {
      const final = finalOf(ties);
      if (final === null) return;
      const { meta } = await db.prepare("UPDATE cups SET state = 'over', champion = ? WHERE id = ? AND state = 'playing'").bind(final.winner, cup.id).run();
      if (meta.changes > 0) await cupNotice(db, now, 'over', cup.id, final.winner).run();
      return;
    }
    await pairUp(desk, cup, next, 'playing');
  }
}

export async function decide(desk: Desk, cup: string, winner: string, loser: string): Promise<boolean> {
  const { db } = desk;
  const { meta } = await db.prepare(`UPDATE ties SET winner = ?1, done = 1 WHERE cup = ?3 AND done = 0 AND ((one = ?1 AND other = ?2) OR (one = ?2 AND other = ?1))
    AND EXISTS (SELECT 1 FROM cups WHERE id = ?3 AND state = 'playing')`).bind(winner, loser, cup).run();
  if (meta.changes === 0) return false;
  const found = await db.prepare('SELECT id, title, game FROM cups WHERE id = ?').bind(cup).first<Cup>();
  if (found === null) throw new Error(`the cup ${cup} is gone`);
  await advance(desk, found);
  return true;
}
