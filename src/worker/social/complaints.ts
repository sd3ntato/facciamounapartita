import { oneOf } from '../../fields.ts';
import { GameError } from '../../game/errors.ts';
import { type Ask, member, memberCalled } from './asking.ts';
import { cupIn } from './cups.ts';

const KINDS = ['player', 'cup'] as const;

export async function complain(ask: Ask): Promise<null> {
  const { db, now, body } = ask;
  const kind = oneOf(body.kind, KINDS);
  const { account } = await member(ask);
  const cup = kind === 'cup' ? (await cupIn(ask)).id : null;
  const player = kind === 'player' ? (await memberCalled(db, body.slug)).account : null;
  if (player === account) throw new GameError('questo sei tu');
  await db.prepare('INSERT OR IGNORE INTO complaints (account, player, cup, at) VALUES (?, ?, ?, ?)').bind(account, player, cup, now).run();
  return null;
}
