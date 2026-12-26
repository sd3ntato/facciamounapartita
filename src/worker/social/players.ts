import { oneOf } from '../../fields.ts';
import { GAMES } from '../../game/kin.ts';
import type { GameName } from '../../game/rules.ts';
import { type Player, RANKED, type Rated } from '../../social.ts';
import { recordsOf } from '../accounts.ts';
import { type Ask, memberCalled } from './asking.ts';
import { bondBetween } from './friends.ts';

const RATED = 'SELECT p.account, p.name, p.avatar, r.game, r.rating, r.played, RANK() OVER (PARTITION BY r.game ORDER BY r.rating DESC) AS place FROM ratings r JOIN profiles p ON p.account = r.account';

interface RatedRow extends Omit<Rated, 'yours'> {
  readonly account: string;
  readonly game: GameName;
}

export async function player({ db, account, body }: Ask): Promise<Player> {
  const found = await memberCalled(db, body.slug);
  const [bond, cups, careers, ratings] = await Promise.all([
    bondBetween(db, account, found.account),
    db.prepare('SELECT COUNT(*) AS won FROM cups WHERE champion = ?').bind(found.account).first<number>('won'),
    recordsOf(db, found.account),
    db.prepare(`WITH rated AS (${RATED}) SELECT * FROM rated WHERE account = ?`).bind(found.account).all<RatedRow>(),
  ]);
  if (cups === null) throw new Error('the database did not count the cups');
  const standings = careers.filter(({ played }) => played > 0).map(career => {
    const rated = ratings.results.find(({ game }) => game === career.game);
    return { ...career, rating: rated?.rating ?? null, place: rated?.place ?? null };
  });
  return { name: found.name, avatar: found.avatar, bond, cups, standings };
}

export async function ranking({ db, account, body }: Ask): Promise<Rated[]> {
  const { results } = await db.prepare(`WITH rated AS (${RATED} WHERE r.game = ?1) SELECT * FROM rated WHERE place <= ${String(RANKED)} OR account = ?2 ORDER BY place, name LIMIT ${String(RANKED * 2)}`).bind(oneOf(body.game, GAMES), account).all<RatedRow>();
  return results.map(({ place, name, avatar, rating, played, account: id }) => ({ place, name, avatar, rating, played, yours: id === account }));
}
