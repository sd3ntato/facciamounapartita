import { favouritesIn } from '../../social.ts';
import { type Ask, signed } from './asking.ts';

export async function favouritesOf(db: D1Database, account: string): Promise<string[] | null> {
  const kept = await db.prepare('SELECT favourites FROM accounts WHERE id = ?').bind(account).first<string>('favourites');
  return kept === null ? null : favouritesIn(JSON.parse(kept));
}

export async function keepFavourites(ask: Ask): Promise<null> {
  await ask.db.prepare('UPDATE accounts SET favourites = ? WHERE id = ?').bind(JSON.stringify(favouritesIn(ask.body.favourites)), signed(ask)).run();
  return null;
}
