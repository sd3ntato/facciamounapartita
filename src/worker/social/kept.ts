import { favouritesIn, type Me } from '../../social.ts';
import { tastesIn } from '../../tastes.ts';

interface KeptRow {
  readonly favourites: string | null;
  readonly tastes: string | null;
}

export async function keptBy(db: D1Database, account: string): Promise<Pick<Me, 'favourites' | 'tastes'>> {
  const row = await db.prepare('SELECT favourites, tastes FROM accounts WHERE id = ?').bind(account).first<KeptRow>();
  const favourites = row?.favourites ?? null;
  return { favourites: favourites === null ? null : favouritesIn(JSON.parse(favourites)), tastes: tastesIn(JSON.parse(row?.tastes ?? '{}')) };
}
