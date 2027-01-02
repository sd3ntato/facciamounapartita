import { favouritesIn } from '../../social.ts';
import { type Ask, signed } from './asking.ts';

export async function keepFavourites(ask: Ask): Promise<null> {
  await ask.db.prepare('UPDATE accounts SET favourites = ? WHERE id = ?').bind(JSON.stringify(favouritesIn(ask.body.favourites)), signed(ask)).run();
  return null;
}
