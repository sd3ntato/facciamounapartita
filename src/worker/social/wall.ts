import { below, flag, maybe, oneOf, text } from '../../fields.ts';
import { decent } from '../../game/decency.ts';
import { invalid, refuse } from '../../game/errors.ts';
import { GAMES } from '../../game/kin.ts';
import { CUP_ID, HIDING_REPORTS, LONGEST_POST, type Post, POSTS_PER_PAGE, type Wall } from '../../social.ts';
import { Refused } from '../requests.ts';
import { type Ask, type Member, member, memberOf } from './asking.ts';

const DAY = 24 * 60 * 60 * 1000;
const POSTS_A_DAY = 30;
const WRITTEN = /^[^\p{Cc}]*$/u;
const LINK = /https?:|www\.|\w\.(?:com|it|net|org|ru|xyz|gg)\b/iu;
const NEWEST = Number.MAX_SAFE_INTEGER;
const REPORTS = '(SELECT COUNT(*) FROM reports WHERE post = p.id)';
const POSTS = `SELECT p.id, p.parent, p.at, p.game, p.cup, p.text, a.name, a.avatar, COALESCE(p.account = ?1, 0) AS yours,
  (SELECT COUNT(*) FROM likes WHERE post = p.id) AS likes, EXISTS (SELECT 1 FROM likes WHERE post = p.id AND account = ?1) AS liked, ${REPORTS} AS reports
  FROM posts p JOIN profiles a ON a.account = p.account
  WHERE NOT EXISTS (SELECT 1 FROM blocks WHERE (blocker = ?1 AND blocked = p.account) OR (blocked = ?1 AND blocker = p.account)) AND (?2 OR ${REPORTS} < ${String(HIDING_REPORTS)})`;

interface Row extends Omit<Post, 'author' | 'yours' | 'liked'> {
  readonly parent: number | null;
  readonly name: string;
  readonly avatar: string;
  readonly yours: number;
  readonly liked: number;
}

function shown({ id, at, text: written, game, cup, likes, reports, name, avatar, yours, liked }: Row, moderator: boolean): Post {
  return { id, author: { name, avatar }, yours: yours === 1, at, text: written, game, cup, likes, liked: liked === 1, reports: moderator ? reports : 0 };
}

function idIn(value: unknown): number {
  return below(value, NEWEST);
}

function beforeIn(value: unknown): number {
  if (value === undefined) return NEWEST;
  if (typeof value !== 'string' || !/^\d{1,15}$/u.test(value)) throw invalid();
  return Number(value);
}

export async function wall(ask: Ask): Promise<Wall> {
  const { db, account, body } = ask;
  const moderator = (await memberOf(ask))?.role === 'moderator';
  const { results } = await db.prepare(`${POSTS} AND p.parent IS NULL AND p.id < ?3 ORDER BY p.id DESC LIMIT ${String(POSTS_PER_PAGE + 1)}`).bind(account, moderator ? 1 : 0, beforeIn(body.before)).all<Row>();
  const page = results.slice(0, POSTS_PER_PAGE);
  const replies = await db.prepare(`${POSTS} AND p.parent IN (SELECT value FROM json_each(?3)) ORDER BY p.id`).bind(account, moderator ? 1 : 0, JSON.stringify(page.map(({ id }) => id))).all<Row>();
  return {
    threads: page.map(row => ({ ...shown(row, moderator), replies: replies.results.filter(({ parent }) => parent === row.id).map(reply => shown(reply, moderator)) })),
    older: results.length > page.length ? page.at(-1)?.id ?? null : null,
    moderator,
  };
}

function writtenIn(value: unknown): string {
  if (typeof value !== 'string' || value.length > LONGEST_POST * 2) throw invalid();
  const written = value.replace(/\s+/gu, ' ').trim();
  refuse(written === '', 'scrivi qualcosa');
  refuse(written.length > LONGEST_POST, `al massimo ${String(LONGEST_POST)} caratteri`);
  if (!WRITTEN.test(written)) throw invalid();
  refuse(LINK.test(written), 'in bacheca niente link');
  refuse(!decent(written), 'in bacheca niente parolacce');
  return written;
}

async function visible(db: D1Database, own: string, id: number): Promise<number | null> {
  const found = await db.prepare(`WITH shown AS (${POSTS}) SELECT id, parent FROM shown WHERE id = ?3`).bind(own, 0, id).first<Pick<Row, 'id' | 'parent'>>();
  if (found === null) throw new Refused(404, 'questo messaggio non c’è più');
  return found.parent;
}

export async function post(ask: Ask): Promise<null> {
  const { db, now, body } = ask;
  const written = writtenIn(body.text);
  const parent = maybe(body.parent, idIn);
  const game = maybe(body.game, value => oneOf(value, GAMES));
  const cup = maybe(body.cup, value => text(value, CUP_ID));
  const { account, role } = await member(ask);
  refuse(role === 'muted', 'non puoi scrivere in bacheca');
  const today = await db.prepare('SELECT COUNT(*) AS posts FROM posts WHERE account = ? AND at > ?').bind(account, now - DAY).first<number>('posts');
  refuse(today !== null && today >= POSTS_A_DAY, 'per oggi hai scritto abbastanza');
  if (parent !== null) refuse(await visible(db, account, parent) !== null, 'si risponde solo al primo messaggio');
  await db.prepare('INSERT INTO posts (account, parent, at, game, cup, text) VALUES (?, ?, ?, ?, (SELECT id FROM cups WHERE id = ?), ?)').bind(account, parent, now, game, cup, written).run();
  return null;
}

export async function like(ask: Ask): Promise<null> {
  const { db, body } = ask;
  const id = idIn(body.post);
  const { account } = await member(ask);
  if (flag(body.wanted)) {
    await visible(db, account, id);
    await db.prepare('INSERT OR IGNORE INTO likes (post, account) VALUES (?, ?)').bind(id, account).run();
  } else await db.prepare('DELETE FROM likes WHERE post = ? AND account = ?').bind(id, account).run();
  return null;
}

export async function report(ask: Ask): Promise<null> {
  const { db, now, body } = ask;
  const id = idIn(body.post);
  const { account } = await member(ask);
  await visible(db, account, id);
  await db.prepare('INSERT OR IGNORE INTO reports (post, account, at) VALUES (?, ?, ?)').bind(id, account, now).run();
  return null;
}

async function moderator(ask: Ask): Promise<Member> {
  const found = await member(ask);
  if (found.role !== 'moderator') throw new Refused(403, 'solo per chi modera');
  return found;
}

export async function absolve(ask: Ask): Promise<null> {
  await moderator(ask);
  await ask.db.prepare('DELETE FROM reports WHERE post = ?').bind(idIn(ask.body.post)).run();
  return null;
}

export async function remove(ask: Ask): Promise<null> {
  const { account, role } = await member(ask);
  await ask.db.prepare('DELETE FROM posts WHERE id = ? AND (account = ? OR ?)').bind(idIn(ask.body.post), account, role === 'moderator' ? 1 : 0).run();
  return null;
}
