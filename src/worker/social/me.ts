import type { GameName } from '../../game/rules.ts';
import { INVITE_LASTS, type Match, type Me, ONLINE, type Person, type Presence } from '../../social.ts';
import { streakOf } from '../accounts.ts';
import { type Ask, memberOf, signed } from './asking.ts';
import { keptBy } from './kept.ts';
import { tidyCups } from './cups.ts';

const FRESH = 60_000;

interface FriendRow extends Person {
  readonly seen: number;
  readonly busy: number;
  readonly accepted: number;
  readonly mine: number;
}

interface InviteRow extends Person {
  readonly game: GameName;
  readonly code: string;
}

function personOf({ name, avatar }: Person): Person {
  return { name, avatar };
}

function presenceOf({ seen, busy }: FriendRow, now: number): Presence {
  if (seen <= now - ONLINE) return 'away';
  return busy > now - 2 * FRESH ? 'playing' : 'online';
}

export async function me(ask: Ask): Promise<Me> {
  const { db, now, body } = ask;
  const account = signed(ask);
  const [profile, lock, streak, { favourites, tastes }] = await Promise.all([memberOf(ask), db.prepare('SELECT 1 FROM passwords WHERE account = ?').bind(account).first(), streakOf(db, account, now), keptBy(db, account)]);
  const locked = lock !== null;
  if (profile === null) return { profile: null, friends: [], asking: [], asked: [], blocked: [], invites: [], matches: [], unread: 0, locked, streak, favourites, tastes };
  const playing = body.playing === 'yes';
  const busy = playing ? now : profile.busy;
  if (profile.seen < now - FRESH || (playing && profile.busy < now - FRESH)) await db.prepare('UPDATE profiles SET seen = ?, busy = ? WHERE account = ?').bind(now, busy, account).run();
  await tidyCups(ask);
  const [bonds, blocked, invites, matches, unread] = await Promise.all([
    db.prepare(`SELECT p.name, p.avatar, p.seen, p.busy, f.accepted, f.asker = ?1 AS mine FROM friendships f
      JOIN profiles p ON p.account = CASE f.asker WHEN ?1 THEN f.asked ELSE f.asker END
      WHERE f.asker = ?1 OR f.asked = ?1 ORDER BY p.slug`).bind(account).all<FriendRow>(),
    db.prepare('SELECT p.name, p.avatar FROM blocks b JOIN profiles p ON p.account = b.blocked WHERE b.blocker = ? ORDER BY p.slug').bind(account).all<Person>(),
    db.prepare('SELECT p.name, p.avatar, i.game, i.code FROM invites i JOIN profiles p ON p.account = i.host WHERE i.guest = ? AND i.at > ? ORDER BY i.at DESC').bind(account, now - INVITE_LASTS).all<InviteRow>(),
    db.prepare(`SELECT c.id AS cup, c.title, c.game, t.code, p.name AS against FROM ties t JOIN cups c ON c.id = t.cup
      JOIN profiles p ON p.account = CASE t.one WHEN ?1 THEN t.other ELSE t.one END
      WHERE (t.one = ?1 OR t.other = ?1) AND t.done = 0 AND c.state = 'playing' ORDER BY t.at`).bind(account).all<Match>(),
    db.prepare('SELECT COUNT(*) AS unread FROM notices WHERE account = ? AND read = 0').bind(account).first<number>('unread'),
  ]);
  if (unread === null) throw new Error('the database did not count the notices');
  const pending = bonds.results.filter(({ accepted }) => accepted === 0);
  return {
    profile: personOf(profile),
    friends: bonds.results.filter(({ accepted }) => accepted === 1).map(friend => ({ ...personOf(friend), presence: presenceOf(friend, now) })),
    asking: pending.filter(({ mine }) => mine === 0).map(personOf),
    asked: pending.filter(({ mine }) => mine === 1).map(personOf),
    blocked: blocked.results,
    invites: invites.results.map(({ game, code, ...host }) => ({ host, game, code })),
    matches: matches.results,
    unread,
    locked,
    streak,
    favourites,
    tastes,
  };
}
