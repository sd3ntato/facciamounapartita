import type { GameName } from '../../game/rules.ts';
import { HIDING_REPORTS, type Notice, type NoticeKind, type Person } from '../../social.ts';
import { type Ask, member } from './asking.ts';

const DAY = 24 * 60 * 60 * 1000;
export const HIDDEN = `(SELECT COUNT(*) FROM reports r JOIN profiles j ON j.account = r.account WHERE r.post = p.id AND p.cleared = 0 AND j.role != 'muted' AND j.at <= r.at - ${String(DAY)}) >= ${String(HIDING_REPORTS)}`;
const SHOWN = 50;
const KEPT = 60 * DAY;

interface Told {
  readonly account: string;
  readonly kind: NoticeKind;
  readonly who: string | null;
  readonly post: number | null;
  readonly cup: string | null;
  readonly game: GameName | null;
}

interface Row extends Omit<Notice, 'who' | 'fresh'>, Person {
  readonly id: number;
  readonly who: string | null;
  readonly read: number;
}

export function notice(db: D1Database, now: number, { account, kind, who, post, cup, game }: Told): D1PreparedStatement {
  return db.prepare(`INSERT INTO notices (account, at, kind, who, post, cup, game, read) SELECT account, ?2, ?3, ?4, ?5, ?6, ?7, 0 FROM profiles WHERE account = ?1 AND ?4 IS NOT ?1 AND NOT EXISTS (SELECT 1 FROM blocks WHERE blocker = ?1 AND blocked = ?4)
    AND NOT EXISTS (SELECT 1 FROM notices WHERE account = ?1 AND kind = ?3 AND who IS ?4 AND post IS ?5 AND cup IS ?6 AND game IS ?7 AND (read = 0 OR kind = 'liked'))`).bind(account, now, kind, who, post, cup, game);
}

export function cupNotice(db: D1Database, now: number, kind: NoticeKind, cup: string, who: string | null): D1PreparedStatement {
  return db.prepare('INSERT INTO notices (account, at, kind, who, cup, read) SELECT account, ?, ?, ?, cup, 0 FROM entrants WHERE cup = ?').bind(now, kind, who, cup);
}

export function missedNotice(db: D1Database, now: number, cup: string): D1PreparedStatement {
  return db.prepare("INSERT INTO notices (account, at, kind, who, cup, read) SELECT account, ?, 'missed', NULL, cup, 0 FROM entrants e WHERE cup = ? AND NOT EXISTS (SELECT 1 FROM ties WHERE cup = e.cup AND (one = e.account OR other = e.account))").bind(now, cup);
}

export function turnNotice(db: D1Database, now: number, { id, game }: { readonly id: string; readonly game: GameName }, code: string, account: string, who: string): D1PreparedStatement {
  return db.prepare("INSERT INTO notices (account, at, kind, who, cup, game, read) SELECT ?, ?, 'turn', ?, cup, ?, 0 FROM ties WHERE cup = ? AND code = ?").bind(account, now, who, game, id, code);
}

export async function notices(ask: Ask): Promise<Notice[]> {
  const { db, now } = ask;
  const { account } = await member(ask);
  const { results } = await db.prepare(`SELECT n.id, n.at, n.kind, n.who, n.game, n.read, COALESCE(a.name, '') AS name, COALESCE(a.avatar, '') AS avatar, n.cup, c.title, c.starts, COALESCE(p.parent, p.id) AS thread, p.text
    FROM notices n LEFT JOIN profiles a ON a.account = n.who LEFT JOIN cups c ON c.id = n.cup LEFT JOIN posts p ON p.id = n.post
    WHERE n.account = ? AND (p.id IS NULL OR NOT ${HIDDEN}) ORDER BY n.id DESC LIMIT ${String(SHOWN)}`).bind(account).all<Row>();
  await db.batch([
    db.prepare('UPDATE notices SET read = 1 WHERE account = ? AND read = 0 AND id <= ?').bind(account, results[0]?.id ?? 0),
    db.prepare('DELETE FROM notices WHERE at < ?').bind(now - KEPT),
  ]);
  return results.map(({ at, kind, game, cup, title, starts, thread, text, who, name, avatar, read }) => ({ at, kind, game, cup, title, starts, thread, text, who: who === null ? null : { name, avatar }, fresh: read === 0 }));
}
