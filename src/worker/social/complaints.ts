import { oneOf } from '../../fields.ts';
import { GameError } from '../../game/errors.ts';
import { type Ask, member, memberCalled } from './asking.ts';
import { cupIn } from './cups.ts';

const KINDS = ['player', 'cup'] as const;

export async function complain(ask: Ask): Promise<null> {
  const { db, now, body } = ask;
  const kind = oneOf(body.kind, KINDS);
  const { account } = await member(ask);
  const [target, name] = kind === 'cup' ? await cupIn(ask).then(({ id, title }) => [id, title]) : await memberCalled(db, body.slug).then(found => [found.account, found.name]);
  if (target === account) throw new GameError('questo sei tu');
  await db.prepare('INSERT OR IGNORE INTO complaints (account, kind, target, name, at) VALUES (?, ?, ?, ?, ?)').bind(account, kind, target, name, now).run();
  return null;
}
