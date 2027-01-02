import { oneOf, text } from '../../fields.ts';
import { GameError } from '../../game/errors.ts';
import { insistDecency } from '../../game/decency.ts';
import { TOKEN_PATTERN } from '../../game/random.ts';
import type { Ranking, Today } from '../../ranking.ts';
import { movesToWin, SOLITAIRES, type SolitaireName } from '../../solitaire/puzzle.ts';
import { countedToday, rankingOf, vouch } from '../daily.ts';
import { dayOf } from '../visits.ts';
import type { Ask } from './asking.ts';
import { validName } from '../../game/naming.ts';

const DAY = 24 * 60 * 60 * 1000;
const WRITTEN = /^[0-9a-z.]{1,4000}$/u;
const KEEP = 'INSERT INTO results (id, game, day, at, name, own, other, margin) VALUES (?, ?, ?, ?, NULL, ?, 0, ?) ON CONFLICT (id) DO UPDATE SET at = excluded.at, own = excluded.own, margin = excluded.margin WHERE excluded.margin > results.margin AND results.game = excluded.game AND results.day = excluded.day';

function nameOf(body: Ask['body']): SolitaireName {
  return oneOf(body.name, SOLITAIRES);
}

function won(name: SolitaireName, day: string, moves: string): number {
  const count = movesToWin(name, day, moves);
  if (count === null) throw new GameError('questa partita non risulta vinta');
  return count;
}

export function solitary({ db, now, body }: Ask): Promise<Today> {
  return countedToday(db, nameOf(body), dayOf(now), null);
}

export async function solved({ db, now, account, body }: Ask): Promise<Ranking> {
  const name = nameOf(body);
  const day = oneOf(body.day, [dayOf(now), dayOf(now - DAY)]);
  const id = text(body.id, TOKEN_PATTERN);
  const moves = won(name, day, text(body.moves, WRITTEN));
  await db.prepare(KEEP).bind(id, name, day, now, moves, -moves).run();
  if (await db.prepare('SELECT id FROM results WHERE id = ? AND game = ? AND day = ?').bind(id, name, day).first() === null) throw new GameError('questa partita è di un’altra sfida');
  await vouch(db, { id, day }, account, now);
  return rankingOf(db, name, { id, day });
}

export async function placed({ db, now, body }: Ask): Promise<Ranking> {
  const name = nameOf(body);
  const [id, day] = [text(body.id, TOKEN_PATTERN), dayOf(now)];
  if (await db.prepare('SELECT id FROM results WHERE id = ? AND game = ? AND day = ?').bind(id, name, day).first() === null) throw new GameError('questa partita non risulta vinta');
  return rankingOf(db, name, { id, day });
}

export async function signSolved({ db, body }: Ask): Promise<Ranking> {
  const name = nameOf(body);
  const id = text(body.id, TOKEN_PATTERN);
  const { as } = body;
  if (typeof as !== 'string' || !validName(as)) throw new GameError('scegli un nome');
  insistDecency(as);
  const found = await db.prepare('UPDATE results SET name = ?, account = NULL WHERE id = ? AND game = ? RETURNING day').bind(as, id, name).first<{ readonly day: string }>();
  if (found === null) throw new GameError('questa partita non risulta vinta');
  return rankingOf(db, name, { id, day: found.day });
}
