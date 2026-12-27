import { below, flag, list, maybe, oneOf, text } from '../../fields.ts';
import { civil } from '../../game/decency.ts';
import { invalid, refuse } from '../../game/errors.ts';
import { GAMES } from '../../game/kin.ts';
import { CUP_ID, hasLink, LONGEST_POST, MOST_PICTURES, OFFICIAL, type Post, POSTS_PER_PAGE, TABLE_WAITS, tidied, type Wall } from '../../social.ts';
import { Refused } from '../requests.ts';
import { key } from '../seating.ts';
import { type Ask, member, memberOf, moderator } from './asking.ts';
import { rationed } from './locks.ts';
import { HIDDEN, notice } from './notices.ts';

const POSTS_A_DAY = 30;
const REPORTS_A_DAY = 10;
const VISIBLE = /[\p{L}\p{N}\p{P}\p{S}]/u;
const MOST_REPLIES = 100;
const NEWEST = Number.MAX_SAFE_INTEGER;
const REPORTS = '(SELECT COUNT(*) FROM reports WHERE post = p.id AND p.cleared = 0)';
const POSTS = `SELECT p.id, p.parent, p.at, p.game, p.cup, p.code, p.text, a.name, a.avatar, COALESCE(p.account = ?1, 0) AS yours,
  (SELECT COUNT(*) FROM likes WHERE post = p.id) AS likes, EXISTS (SELECT 1 FROM likes WHERE post = p.id AND account = ?1) AS liked, ${REPORTS} AS reports,
  (SELECT json_group_array(id) FROM pictures WHERE post = p.id) AS pictures
  FROM posts p JOIN profiles a ON a.account = p.account
  WHERE NOT EXISTS (SELECT 1 FROM blocks WHERE (blocker = ?1 AND blocked = p.account) OR (blocked = ?1 AND blocker = p.account)) AND (?2 OR NOT ${HIDDEN})`;

interface Row extends Omit<Post, 'author' | 'yours' | 'liked' | 'pictures'> {
  readonly parent: number | null;
  readonly name: string;
  readonly avatar: string;
  readonly yours: number;
  readonly liked: number;
  readonly pictures: string;
}

function shown({ id, at, text: written, game, cup, code, likes, reports, name, avatar, yours, liked, pictures }: Row, judge: boolean, now: number): Post {
  return { id, author: { name, avatar }, yours: yours === 1, at, text: written, game, cup, code: at > now - TABLE_WAITS ? code : null, likes, liked: liked === 1, reports: judge ? reports : 0, pictures: list(JSON.parse(pictures), MOST_PICTURES, idIn) };
}

function idIn(value: unknown): number {
  return below(value, NEWEST);
}

function numberIn<N extends number | null>(value: unknown, missing: N): number | N {
  if (value === undefined) return missing;
  if (typeof value !== 'string' || !/^\d{1,15}$/u.test(value)) throw invalid();
  return Number(value);
}

export async function wall(ask: Ask): Promise<Wall> {
  const { db, now, account, body } = ask;
  const reader = await memberOf(ask);
  const judge = reader?.role === 'moderator';
  const only = numberIn(body.thread, null);
  const { results } = await db.prepare(`${POSTS} AND p.parent IS NULL AND p.id < ?3 AND (?4 IS NULL OR p.id = ?4) ORDER BY p.id DESC LIMIT ${String(POSTS_PER_PAGE + 1)}`).bind(account, judge ? 1 : 0, numberIn(body.before, NEWEST), only).all<Row>();
  const page = results.slice(0, POSTS_PER_PAGE);
  const replies = await db.prepare(`${POSTS} AND p.parent IN (SELECT value FROM json_each(?3)) ORDER BY p.id`).bind(account, judge ? 1 : 0, JSON.stringify(page.map(({ id }) => id))).all<Row>();
  return {
    threads: page.map(row => ({ ...shown(row, judge, now), replies: replies.results.filter(({ parent }) => parent === row.id).map(reply => shown(reply, judge, now)) })),
    older: results.length > page.length ? page.at(-1)?.id ?? null : null,
    moderator: judge,
  };
}

function writtenIn(value: unknown, author: string): string {
  if (typeof value !== 'string' || value.length > LONGEST_POST * 2) throw invalid();
  const written = tidied(value);
  refuse(!VISIBLE.test(written), 'scrivi qualcosa');
  refuse(written.length > LONGEST_POST, `al massimo ${String(LONGEST_POST)} caratteri`);
  refuse(author !== OFFICIAL && hasLink(written), 'in bacheca niente link');
  refuse(!civil(written), 'in bacheca niente parolacce');
  return written;
}

async function visible(db: D1Database, own: string, id: number): Promise<number | null> {
  const found = await db.prepare(`WITH shown AS (${POSTS}) SELECT id, parent FROM shown WHERE id = ?3`).bind(own, 0, id).first<Pick<Row, 'id' | 'parent'>>();
  if (found === null) throw new Refused(404, 'questo messaggio non c’è più');
  return found.parent;
}

async function tell({ db, now }: Ask, to: readonly string[], kind: 'replied' | 'liked', who: string, about: number | null): Promise<void> {
  if (to.length > 0) await db.batch(to.map(account => notice(db, now, { account, kind, who, post: about, cup: null, game: null })));
}

async function thread({ db }: Ask, parent: number): Promise<string[]> {
  const { results } = await db.prepare('SELECT DISTINCT account FROM posts WHERE id = ?1 OR parent = ?1').bind(parent).all<{ readonly account: string }>();
  return results.map(({ account }) => account);
}

export async function post(ask: Ask): Promise<null> {
  const { db, now, body } = ask;
  const parent = maybe(body.parent, idIn);
  const game = maybe(body.game, value => oneOf(value, GAMES));
  const cup = maybe(body.cup, value => text(value, CUP_ID));
  const code = maybe(body.code, key);
  const { account, name, role } = await member(ask);
  refuse(role === 'muted', 'non puoi scrivere in bacheca');
  const written = writtenIn(body.text, name);
  if (parent !== null) {
    refuse(await visible(db, account, parent) !== null, 'si risponde solo al primo messaggio');
    const replies = await db.prepare('SELECT COUNT(*) AS replies FROM posts WHERE parent = ?').bind(parent).first<number>('replies');
    refuse(replies !== null && replies >= MOST_REPLIES, 'qui ci sono già troppe risposte');
  }
  await rationed(ask, `post ${account}`, POSTS_A_DAY, 'per oggi hai scritto abbastanza');
  const id = await db.prepare('INSERT INTO posts (account, parent, at, game, cup, code, text, cleared) VALUES (?, ?, ?, ?, (SELECT id FROM cups WHERE id = ?), ?, ?, 0) RETURNING id').bind(account, parent, now, game, cup, game === null ? null : code, written).first<number>('id');
  if (parent !== null) await tell(ask, await thread(ask, parent), 'replied', account, id);
  return null;
}

export async function like(ask: Ask): Promise<null> {
  const { db, body } = ask;
  const id = idIn(body.post);
  const { account } = await member(ask);
  if (flag(body.wanted)) {
    await visible(db, account, id);
    await db.prepare('INSERT OR IGNORE INTO likes (post, account) VALUES (?, ?)').bind(id, account).run();
    const author = await db.prepare('SELECT account FROM posts WHERE id = ?').bind(id).first<string>('account');
    await tell(ask, author === null ? [] : [author], 'liked', account, id);
  } else await db.prepare('DELETE FROM likes WHERE post = ? AND account = ?').bind(id, account).run();
  return null;
}

export async function report(ask: Ask): Promise<null> {
  const { db, now, body } = ask;
  const id = idIn(body.post);
  const { account } = await member(ask);
  await visible(db, account, id);
  await rationed(ask, `report ${account}`, REPORTS_A_DAY, 'per oggi hai segnalato abbastanza');
  await db.prepare('INSERT OR IGNORE INTO reports (post, account, at) VALUES (?, ?, ?)').bind(id, account, now).run();
  return null;
}

export async function absolve(ask: Ask): Promise<null> {
  await moderator(ask);
  await ask.db.prepare('UPDATE posts SET cleared = 1 WHERE id = ?').bind(idIn(ask.body.post)).run();
  return null;
}

export async function remove(ask: Ask): Promise<null> {
  const { account, role } = await member(ask);
  await ask.db.prepare('DELETE FROM posts WHERE id = ? AND (account = ? OR ?)').bind(idIn(ask.body.post), account, role === 'moderator' ? 1 : 0).run();
  return null;
}
