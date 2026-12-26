import { flag, oneOf, text } from '../../fields.ts';
import { firstRound, FEWEST_ENTRANTS, MOST_ENTRANTS } from '../../game/bracket.ts';
import { decent } from '../../game/decency.ts';
import { invalid, refuse } from '../../game/errors.ts';
import { GAMES } from '../../game/kin.ts';
import { shuffled } from '../../game/random.ts';
import type { GameName } from '../../game/rules.ts';
import { CHECK_IN, type Cup, CUP_ID, type CupLine, type CupState, LONGEST_TITLE, ONLINE, type Person, type Tie, WALKOVER } from '../../social.ts';
import { Refused } from '../requests.ts';
import { type Ask, type Member, member, memberCalled } from './asking.ts';
import { advance, decide, type Desk, pairUp } from './bracket.ts';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const SOONEST = 5 * MINUTE;
const FARTHEST = 60 * DAY;
const TOO_LATE = 60 * MINUTE;
const MOST_OPEN = 3;
const SHOWN_OVER = 10;
const DUE_AT_ONCE = 5;
const TITLE = new RegExp(`^[\\p{L}\\p{N}][\\p{L}\\p{N} .,:'’°!?&()-]{2,${String(LONGEST_TITLE - 1)}}$`, 'u');
const LINES = 'SELECT c.id, c.title, c.game, c.starts, c.state, p.name AS champion, (SELECT COUNT(*) FROM entrants WHERE cup = c.id) AS entrants FROM cups c LEFT JOIN profiles p ON p.account = c.champion';

interface DueRow {
  readonly id: string;
  readonly game: GameName;
  readonly starts: number;
}

interface CupRow extends DueRow {
  readonly host: string | null;
  readonly state: CupState;
}

interface TieRow extends Omit<Tie, 'done'> {
  readonly done: number;
}

interface EntrantRow extends Person {
  readonly account: string;
}

async function setState(db: D1Database, id: string, from: CupState, to: CupState): Promise<boolean> {
  const { meta } = await db.prepare('UPDATE cups SET state = ? WHERE id = ? AND state = ?').bind(to, id, from).run();
  return meta.changes > 0;
}

async function begin(desk: Desk, { id, game, starts }: DueRow): Promise<void> {
  const { db, now } = desk;
  if (!await setState(db, id, 'open', 'playing')) return;
  try {
    const { results } = await db.prepare('SELECT e.account FROM entrants e JOIN profiles p ON p.account = e.account WHERE e.cup = ? AND p.seen >= ?').bind(id, starts - CHECK_IN).all<Pick<EntrantRow, 'account'>>();
    if (results.length < FEWEST_ENTRANTS || now > starts + TOO_LATE) {
      await setState(db, id, 'playing', 'void');
      return;
    }
    await pairUp(desk, id, game, firstRound(shuffled(results.map(({ account }) => account))));
    await advance(desk, id, game);
  } catch (error) {
    await db.prepare('DELETE FROM ties WHERE cup = ?').bind(id).run();
    await setState(db, id, 'playing', 'open');
    throw error;
  }
}

export async function openDue(desk: Desk): Promise<void> {
  try {
    const { results } = await desk.db.prepare(`SELECT id, game, starts FROM cups WHERE state = 'open' AND starts <= ? LIMIT ${String(DUE_AT_ONCE)}`).bind(desk.now - CHECK_IN).all<DueRow>();
    for (const due of results) await begin(desk, due);
  } catch (error) {
    console.error(error);
  }
}

export async function cups(ask: Ask): Promise<CupLine[]> {
  await openDue(ask);
  const { results } = await ask.db.prepare(`SELECT * FROM (${LINES} WHERE c.state IN ('open', 'playing') ORDER BY c.starts)
    UNION ALL SELECT * FROM (${LINES} WHERE c.state = 'over' ORDER BY c.starts DESC LIMIT ${String(SHOWN_OVER)})`).all<CupLine>();
  return results;
}

function cupId(value: unknown): string {
  return text(value, CUP_ID);
}

async function cupIn({ db, body }: Ask): Promise<CupRow> {
  const found = await db.prepare('SELECT id, host, game, starts, state FROM cups WHERE id = ?').bind(cupId(body.cup)).first<CupRow>();
  if (found === null) throw new Refused(404, 'torneo non trovato');
  return found;
}

export async function cupLine(db: D1Database, id: string): Promise<CupLine | null> {
  return db.prepare(`${LINES} WHERE c.id = ?`).bind(id).first<CupLine>();
}

export async function cup(ask: Ask): Promise<Cup> {
  await openDue(ask);
  const { db, account } = ask;
  const { id, host } = await cupIn(ask);
  const [line, owner, entrants, ties] = await Promise.all([
    cupLine(db, id),
    db.prepare('SELECT name, avatar FROM profiles WHERE account = ?').bind(host).first<Person>(),
    db.prepare('SELECT p.account, p.name, p.avatar FROM entrants e JOIN profiles p ON p.account = e.account WHERE e.cup = ? ORDER BY e.at').bind(id).all<EntrantRow>(),
    db.prepare(`SELECT t.round, t.slot, one.name AS one, other.name AS other, winner.name AS winner, t.done, t.at FROM ties t
      LEFT JOIN profiles one ON one.account = t.one LEFT JOIN profiles other ON other.account = t.other LEFT JOIN profiles winner ON winner.account = t.winner
      WHERE t.cup = ? ORDER BY t.round, t.slot`).bind(id).all<TieRow>(),
  ]);
  if (line === null) throw new Refused(404, 'torneo non trovato');
  return {
    ...line,
    host: owner,
    people: entrants.results.map(({ name, avatar }) => ({ name, avatar })),
    ties: ties.results.map(tie => ({ ...tie, done: tie.done === 1 })),
    entered: entrants.results.some(entrant => entrant.account === account),
    yours: account !== null && host === account,
  };
}

function startIn(value: unknown, now: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value)) throw invalid();
  refuse(value < now + SOONEST, 'scegli un’ora più avanti');
  refuse(value > now + FARTHEST, 'al massimo tra due mesi');
  return value;
}

export async function createCup(ask: Ask): Promise<string> {
  const { db, now, body } = ask;
  const { title } = body;
  if (typeof title !== 'string' || !TITLE.test(title)) throw new Refused(400, `il nome del torneo va da 3 a ${String(LONGEST_TITLE)} caratteri`);
  refuse(!decent(title), 'serve un altro nome');
  const game = oneOf(body.game, GAMES);
  const starts = startIn(body.starts, now);
  const { account, role } = await member(ask);
  refuse(role === 'muted', 'non puoi creare tornei');
  const open = await db.prepare("SELECT COUNT(*) AS open FROM cups WHERE host = ? AND state = 'open'").bind(account).first<number>('open');
  refuse(open !== null && open >= MOST_OPEN, `puoi avere al massimo ${String(MOST_OPEN)} tornei in programma`);
  const id = crypto.randomUUID().slice(0, 8);
  await db.batch([
    db.prepare("INSERT INTO cups (id, host, title, game, starts, state, champion) VALUES (?, ?, ?, ?, ?, 'open', NULL)").bind(id, account, title, game, starts),
    db.prepare('INSERT INTO entrants (cup, account, at) VALUES (?, ?, ?)').bind(id, account, now),
  ]);
  return id;
}

export async function enter(ask: Ask): Promise<null> {
  const { db, now, body } = ask;
  const { account } = await member(ask);
  const { id, state } = await cupIn(ask);
  refuse(state !== 'open', 'le iscrizioni sono chiuse');
  if (!flag(body.wanted)) {
    await db.prepare('DELETE FROM entrants WHERE cup = ? AND account = ?').bind(id, account).run();
    return null;
  }
  await db.prepare(`INSERT OR IGNORE INTO entrants (cup, account, at) SELECT ?1, ?2, ?3 WHERE (SELECT COUNT(*) FROM entrants WHERE cup = ?1) < ${String(MOST_ENTRANTS)}`).bind(id, account, now).run();
  refuse(await db.prepare('SELECT 1 FROM entrants WHERE cup = ? AND account = ?').bind(id, account).first() === null, 'il torneo è al completo');
  return null;
}

async function arbiter(ask: Ask): Promise<CupRow> {
  const [found, { account, role }] = await Promise.all([cupIn(ask), member(ask)]);
  if (found.host !== account && role !== 'moderator') throw new Refused(403, 'solo per chi organizza');
  return found;
}

export async function cancel(ask: Ask): Promise<null> {
  const { id } = await arbiter(ask);
  await ask.db.prepare("UPDATE cups SET state = 'void' WHERE id = ? AND state IN ('open', 'playing')").bind(id).run();
  return null;
}

export async function award(ask: Ask): Promise<null> {
  const { id } = await arbiter(ask);
  const [winner, loser] = await Promise.all([memberCalled(ask.db, ask.body.winner), memberCalled(ask.db, ask.body.loser)]);
  refuse(!await decide(ask, id, winner.account, loser.account), 'questa partita è già decisa');
  return null;
}

async function opponentOf({ db }: Ask, id: string, own: string): Promise<Member & { readonly at: number }> {
  const found = await db.prepare(`SELECT p.account, p.name, p.avatar, p.role, p.seen, t.at FROM ties t JOIN profiles p ON p.account = CASE t.one WHEN ?1 THEN t.other ELSE t.one END
    WHERE t.cup = ?2 AND t.done = 0 AND (t.one = ?1 OR t.other = ?1)`).bind(own, id).first<Member & { readonly at: number }>();
  if (found === null) throw new Refused(404, 'non hai partite da giocare');
  return found;
}

export async function claim(ask: Ask): Promise<null> {
  const { account } = await member(ask);
  const { id } = await cupIn(ask);
  const { account: other, seen, at } = await opponentOf(ask, id, account);
  refuse(ask.now < at + WALKOVER, 'aspetta ancora qualche minuto');
  refuse(seen > ask.now - ONLINE, 'il tuo avversario è collegato');
  refuse(!await decide(ask, id, account, other), 'questa partita è già decisa');
  return null;
}

export async function withdraw(desk: Desk, account: string): Promise<void> {
  const { results } = await desk.db.prepare('SELECT cup, CASE one WHEN ?1 THEN other ELSE one END AS other FROM ties WHERE done = 0 AND (one = ?1 OR other = ?1)').bind(account).all<{ readonly cup: string; readonly other: string }>();
  for (const { cup: id, other } of results) await decide(desk, id, other, account);
}
