import { tastesIn } from '../../tastes.ts';
import { type Ask, signed } from './asking.ts';

export async function keepTastes(ask: Ask): Promise<null> {
  await ask.db.prepare("UPDATE accounts SET tastes = json_patch(COALESCE(tastes, '{}'), ?) WHERE id = ?").bind(JSON.stringify(tastesIn(ask.body.tastes)), signed(ask)).run();
  return null;
}
