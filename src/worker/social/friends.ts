import { flag, oneOf } from '../../fields.ts';
import { refuse } from '../../game/errors.ts';
import { GAMES } from '../../game/kin.ts';
import type { GameName } from '../../game/rules.ts';
import type { Bond } from '../../social.ts';
import { key } from '../seating.ts';
import { type Ask, type Member, member, memberCalled } from './asking.ts';
import { rationed } from './locks.ts';
import { notice } from './notices.ts';

const ASKED_A_DAY = 2;
const MOST_ASKED = 200;
const MOST_WAITING = 500;
const FRIENDLY = "kind IN ('asked', 'accepted', 'invited', 'declined')";
const FRIENDSHIP = '((asker = ?1 AND asked = ?2) OR (asker = ?2 AND asked = ?1))';

interface Pair {
  readonly own: Member;
  readonly other: Member;
}

async function pairIn(ask: Ask): Promise<Pair> {
  const [own, other] = await Promise.all([member(ask), memberCalled(ask.db, ask.body.slug)]);
  refuse(own.account === other.account, 'questo sei tu');
  return { own, other };
}

function forgotten(db: D1Database, { own, other }: Pair, kinds: string): D1PreparedStatement[] {
  return [
    db.prepare(`DELETE FROM friendships WHERE ${FRIENDSHIP}`).bind(own.account, other.account),
    db.prepare(`DELETE FROM notices WHERE ${kinds} AND ((account = ?1 AND who = ?2) OR (account = ?2 AND who = ?1))`).bind(own.account, other.account),
    db.prepare('DELETE FROM invites WHERE (host = ?1 AND guest = ?2) OR (host = ?2 AND guest = ?1)').bind(own.account, other.account),
  ];
}

export async function befriend(ask: Ask): Promise<null> {
  const { db, now, body } = ask;
  const pair = await pairIn(ask);
  const [own, other] = [pair.own.account, pair.other.account];
  if (!flag(body.wanted)) {
    await db.batch(forgotten(db, pair, FRIENDLY));
    return null;
  }
  const blocked = await db.prepare('SELECT 1 FROM blocks WHERE (blocker = ?1 AND blocked = ?2) OR (blocker = ?2 AND blocked = ?1)').bind(own, other).first();
  refuse(blocked !== null, 'questo giocatore non si può aggiungere');
  const { meta } = await db.prepare('UPDATE friendships SET accepted = 1 WHERE asker = ? AND asked = ? AND accepted = 0').bind(other, own).run();
  if (meta.changes > 0) {
    await notice(db, now, { account: other, kind: 'accepted', who: own, post: null, cup: null, game: null }).run();
    return null;
  }
  const asked = await db.prepare('SELECT COUNT(*) AS asked FROM friendships WHERE asker = ?').bind(own).first<number>('asked');
  refuse(asked !== null && asked >= MOST_ASKED, 'hai già troppi amici');
  const waiting = await db.prepare('SELECT COUNT(*) AS waiting FROM friendships WHERE asked = ?').bind(other).first<number>('waiting');
  refuse(waiting !== null && waiting >= MOST_WAITING, 'questo giocatore ha già troppe richieste');
  await rationed(ask, `friend ${own} ${other}`, ASKED_A_DAY, 'per oggi basta richieste a questo giocatore');
  const { meta: added } = await db.prepare('INSERT OR IGNORE INTO friendships (asker, asked, accepted, at) VALUES (?, ?, 0, ?)').bind(own, other, now).run();
  if (added.changes > 0) await notice(db, now, { account: other, kind: 'asked', who: own, post: null, cup: null, game: null }).run();
  return null;
}

export async function block(ask: Ask): Promise<null> {
  const { db, body } = ask;
  const pair = await pairIn(ask);
  const [own, other] = [pair.own.account, pair.other.account];
  if (flag(body.wanted)) await db.batch([...forgotten(db, pair, "kind != 'turn'"), db.prepare('INSERT OR IGNORE INTO blocks (blocker, blocked) VALUES (?, ?)').bind(own, other)]);
  else await db.prepare('DELETE FROM blocks WHERE blocker = ? AND blocked = ?').bind(own, other).run();
  return null;
}

export async function bondBetween(db: D1Database, own: string | null, other: string): Promise<Bond> {
  if (own === null) return 'none';
  if (own === other) return 'self';
  if (await db.prepare('SELECT 1 FROM blocks WHERE blocker = ? AND blocked = ?').bind(own, other).first() !== null) return 'blocked';
  const found = await db.prepare(`SELECT accepted, asker = ?1 AS mine FROM friendships WHERE ${FRIENDSHIP}`).bind(own, other).first<{ readonly accepted: number; readonly mine: number }>();
  if (found === null) return 'none';
  if (found.accepted === 1) return 'friend';
  return found.mine === 1 ? 'asked' : 'asking';
}

export async function invite(ask: Ask): Promise<null> {
  const { db, now, body } = ask;
  const game = oneOf(body.game, GAMES);
  const code = key(body.code);
  const { own, other } = await pairIn(ask);
  refuse(await bondBetween(db, own.account, other.account) !== 'friend', 'puoi invitare solo i tuoi amici');
  await db.batch([
    db.prepare('INSERT OR REPLACE INTO invites (host, guest, game, code, at) VALUES (?, ?, ?, ?, ?)').bind(own.account, other.account, game, code, now),
    notice(db, now, { account: other.account, kind: 'invited', who: own.account, post: null, cup: null, game }),
  ]);
  return null;
}

export async function answered(ask: Ask): Promise<null> {
  const { own, other } = await pairIn(ask);
  const { db, now, body } = ask;
  const game = await db.prepare('DELETE FROM invites WHERE host = ? AND guest = ? RETURNING game').bind(other.account, own.account).first<GameName>('game');
  await db.prepare("DELETE FROM notices WHERE account = ? AND who = ? AND kind = 'invited'").bind(own.account, other.account).run();
  if (game !== null && !flag(body.coming)) await notice(db, now, { account: other.account, kind: 'declined', who: own.account, post: null, cup: null, game }).run();
  return null;
}
