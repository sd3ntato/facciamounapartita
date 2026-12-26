import { oneOf } from '../../fields.ts';
import { GAMES } from '../../game/kin.ts';
import type { GameName } from '../../game/rules.ts';
import { type Duels, type Player, RANKED, type Rated } from '../../social.ts';
import { recordsOf } from '../accounts.ts';
import { type Ask, memberCalled, memberOf } from './asking.ts';
import { bondBetween } from './friends.ts';

const CUP_THAT_COUNTS = 4;
const RATED = 'SELECT p.account, p.name, p.avatar, r.game, r.rating, r.played, RANK() OVER (PARTITION BY r.game ORDER BY r.rating DESC) AS place FROM ratings r JOIN profiles p ON p.account = r.account';

interface RatedRow extends Omit<Rated, 'yours'> {
  readonly account: string;
  readonly game: GameName;
}

async function duelsBetween(db: D1Database, own: string | null, other: string): Promise<Duels> {
  const found = await db.prepare('SELECT COUNT(CASE WHEN winner = ?1 THEN 1 END) AS won, COUNT(CASE WHEN winner = ?2 THEN 1 END) AS lost FROM duels WHERE seats = 2 AND ((one = ?1 AND other = ?2) OR (one = ?2 AND other = ?1))').bind(own, other).first<Duels>();
  if (found === null) throw new Error('the database did not count the duels');
  return found;
}

export async function player(ask: Ask): Promise<Player> {
  const { db, account, body } = ask;
  const found = await memberCalled(db, body.slug);
  const [bond, cups, duels, careers, ratings] = await Promise.all([
    bondBetween(db, account, found.account),
    db.prepare(`SELECT COUNT(*) AS won FROM cups c WHERE champion = ? AND (SELECT COUNT(*) FROM ties WHERE cup = c.id AND code IS NOT NULL) >= ${String(CUP_THAT_COUNTS - 1)}`).bind(found.account).first<number>('won'),
    duelsBetween(db, account, found.account),
    recordsOf(db, found.account),
    db.prepare(`WITH rated AS (${RATED}) SELECT * FROM rated WHERE account = ?`).bind(found.account).all<RatedRow>(),
  ]);
  if (cups === null) throw new Error('the database did not count the cups');
  const standings = careers.filter(({ played }) => played > 0).map(career => {
    const rated = ratings.results.find(({ game }) => game === career.game);
    return { ...career, rating: rated?.rating ?? null, place: rated?.place ?? null };
  });
  const arbiter = (await memberOf(ask))?.role === 'moderator';
  return { name: found.name, avatar: found.avatar, bond, cups, duels, arbiter, muted: arbiter && found.role === 'muted', standings };
}

export async function ranking({ db, account, body }: Ask): Promise<Rated[]> {
  const { results } = await db.prepare(`WITH rated AS (${RATED} WHERE r.game = ?1) SELECT * FROM rated WHERE place <= ${String(RANKED)} OR account = ?2 ORDER BY place, name LIMIT ${String(RANKED * 2)}`).bind(oneOf(body.game, GAMES), account).all<RatedRow>();
  return results.map(({ place, name, avatar, rating, played, account: id }) => ({ place, name, avatar, rating, played, yours: id === account }));
}
