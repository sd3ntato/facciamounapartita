import { flag, oneOf, text } from '../../fields.ts';
import { firstRound, FEWEST_ENTRANTS, MOST_ENTRANTS } from '../../game/bracket.ts';
import { civil } from '../../game/decency.ts';
import { invalid, refuse } from '../../game/errors.ts';
import { DUELS } from '../../game/seating.ts';
import { shuffled } from '../../game/random.ts';
import type { GameName } from '../../game/rules.ts';
import { CHECK_IN, type Cup, CUP_ID, CUP_SOON, type CupLine, type CupState, GONE, hasLink, LONGEST_TITLE, type Person, SHORTEST_TITLE, tidied, type Tie, WALKOVER } from '../../social.ts';
import { Refused } from '../requests.ts';
import { roomsOf } from '../rooms.ts';
import { type Ask, type Member, member, memberCalled, memberOf } from './asking.ts';
import { advance, type Cup as Bracketed, concede, concludeAt, type Desk, pairUp } from './bracket.ts';
import { cupNotice, missedNotice, notice } from './notices.ts';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const SOONEST = 5 * MINUTE;
const FARTHEST = 60 * DAY;
const TOO_LATE = 60 * MINUTE;
const MOST_OPEN = 3;
const SHOWN_OVER = 10;
const SHOWN_NEXT = 50;
const AT_ONCE = 5;
const STALE = 2 * 60 * MINUTE;
const LINES = 'SELECT c.id, c.title, c.game, c.starts, c.state, p.name AS champion, (SELECT COUNT(*) FROM entrants WHERE cup = c.id) AS entrants FROM cups c LEFT JOIN profiles p ON p.account = c.champion';

interface DueRow extends Bracketed {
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

async function callOff({ db, now }: Desk, id: string, from: CupState): Promise<void> {
  const { meta } = await db.prepare("UPDATE cups SET state = 'void' WHERE id = ? AND state = ?").bind(id, from).run();
  if (meta.changes > 0) await cupNotice(db, now, 'void', id, null).run();
}

async function begin(desk: Desk, due: DueRow): Promise<void> {
  const { db, now } = desk;
  const { id, starts } = due;
  const { results } = await db.prepare('SELECT e.account FROM entrants e JOIN profiles p ON p.account = e.account WHERE e.cup = ? AND p.seen >= ?').bind(id, starts - CHECK_IN).all<Pick<EntrantRow, 'account'>>();
  if (results.length < FEWEST_ENTRANTS || now > starts + TOO_LATE) {
    await callOff(desk, id, 'open');
    return;
  }
  if (await pairUp(desk, due, firstRound(shuffled(results.map(({ account }) => account))), 'open')) await missedNotice(db, now, id).run();
  await advance(desk, due);
}

interface OpenTie {
  readonly one: string;
  readonly other: string;
  readonly code: string;
  readonly at: number;
}

async function passOver(desk: Desk, id: string, winner: string, loser: string): Promise<boolean> {
  const passed = await concede(desk, id, winner, loser);
  if (passed) await notice(desk.db, desk.now, { account: loser, kind: 'absent', who: winner, post: null, cup: id, game: null }).run();
  return passed;
}

async function passAbsent(desk: Desk, cup: DueRow): Promise<void> {
  const { db, env, now } = desk;
  const { meta } = await db.prepare('UPDATE cups SET checked = ?1 WHERE id = ?2 AND checked <= ?1 - ?3').bind(now, cup.id, MINUTE).run();
  if (meta.changes === 0) return;
  const { results } = await db.prepare('SELECT one, other, code, at FROM ties WHERE cup = ? AND done = 0 AND at <= ?').bind(cup.id, now - WALKOVER).all<OpenTie>();
  for (const { one, other, code, at } of results) {
    const { account, since } = await roomsOf(env, cup.game).table(code).holding();
    if (since > now - WALKOVER) continue;
    if (account === one) await passOver(desk, cup.id, other, one);
    else if (account === other) await passOver(desk, cup.id, one, other);
    else if (at <= now - STALE) {
      await db.prepare('UPDATE ties SET done = 1 WHERE cup = ? AND code = ? AND done = 0').bind(cup.id, code).run();
      await concludeAt(desk, cup.game, code);
    }
  }
  await advance(desk, cup);
}

export async function tidyCups(desk: Desk): Promise<void> {
  const { db, now } = desk;
  try {
    const [soon, due, waited] = await Promise.all([
      db.prepare(`SELECT id, title, game, starts FROM cups WHERE state = 'open' AND warned = 0 AND starts <= ? LIMIT ${String(AT_ONCE)}`).bind(now + CUP_SOON).all<DueRow>(),
      db.prepare(`SELECT id, title, game, starts FROM cups WHERE state = 'open' AND starts <= ? ORDER BY starts LIMIT ${String(AT_ONCE)}`).bind(now - CHECK_IN).all<DueRow>(),
      db.prepare(`SELECT id, title, game, starts FROM cups c WHERE state = 'playing' AND checked <= ?1 AND EXISTS (SELECT 1 FROM ties WHERE cup = c.id AND done = 0 AND at <= ?2) ORDER BY checked LIMIT ${String(AT_ONCE)}`).bind(now - MINUTE, now - WALKOVER).all<DueRow>(),
    ]);
    for (const { id } of soon.results) {
      const { meta } = await db.prepare('UPDATE cups SET warned = 1 WHERE id = ? AND warned = 0').bind(id).run();
      if (meta.changes > 0) await cupNotice(db, now, 'soon', id, null).run();
    }
    for (const cup of due.results) await begin(desk, cup);
    for (const cup of waited.results) await passAbsent(desk, cup);
  } catch (error) {
    console.error(error);
  }
}

export async function cups(ask: Ask): Promise<CupLine[]> {
  await tidyCups(ask);
  const { results } = await ask.db.prepare(`SELECT * FROM (${LINES} WHERE c.state IN ('open', 'playing') ORDER BY entrants < ${String(FEWEST_ENTRANTS)}, c.starts LIMIT ${String(SHOWN_NEXT)})
    UNION ALL SELECT * FROM (${LINES} WHERE c.state = 'over' ORDER BY c.starts DESC LIMIT ${String(SHOWN_OVER)})`).all<CupLine>();
  return results;
}

function cupId(value: unknown): string {
  return text(value, CUP_ID);
}

export async function cupIn({ db, body }: Ask): Promise<CupRow> {
  const found = await db.prepare('SELECT id, host, title, game, starts, state FROM cups WHERE id = ?').bind(cupId(body.cup)).first<CupRow>();
  if (found === null) throw new Refused(404, 'torneo non trovato');
  return found;
}

export async function cupLine(db: D1Database, id: string): Promise<CupLine | null> {
  return db.prepare(`${LINES} WHERE c.id = ?`).bind(id).first<CupLine>();
}

export async function cup(ask: Ask): Promise<Cup> {
  await tidyCups(ask);
  const { db, account } = ask;
  const found = await cupIn(ask);
  const { id, host, state } = found;
  if (state === 'playing') await advance(ask, found);
  const role = (await memberOf(ask))?.role;
  const [line, owner, entrants, ties] = await Promise.all([
    cupLine(db, id),
    db.prepare('SELECT name, avatar FROM profiles WHERE account = ?').bind(host).first<Person>(),
    db.prepare('SELECT p.account, p.name, p.avatar FROM entrants e JOIN profiles p ON p.account = e.account WHERE e.cup = ? ORDER BY e.at').bind(id).all<EntrantRow>(),
    db.prepare(`SELECT t.round, t.slot, one.name AS one, other.name AS other, winner.name AS winner, t.done, t.at, CASE t.done WHEN 0 THEN t.code END AS code FROM ties t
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
    arbiter: (account !== null && host === account) || role === 'moderator',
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
  if (typeof body.title !== 'string') throw invalid();
  const title = tidied(body.title);
  const playing = flag(body.playing);
  refuse(title.length < SHORTEST_TITLE || title.length > LONGEST_TITLE, `il nome del torneo va da ${String(SHORTEST_TITLE)} a ${String(LONGEST_TITLE)} caratteri`);
  refuse(!civil(title) || hasLink(title), 'serve un altro nome');
  const game = oneOf(body.game, DUELS);
  const starts = startIn(body.starts, now);
  const { account, role } = await member(ask);
  refuse(role === 'muted', 'non puoi creare tornei');
  const open = await db.prepare("SELECT COUNT(*) AS open FROM cups WHERE host = ? AND state = 'open'").bind(account).first<number>('open');
  refuse(open !== null && open >= MOST_OPEN, `puoi avere al massimo ${String(MOST_OPEN)} tornei in programma`);
  const id = crypto.randomUUID().slice(0, 8);
  await db.batch([
    db.prepare("INSERT INTO cups (id, host, title, game, starts, state, champion, warned, checked) VALUES (?, ?, ?, ?, ?, 'open', NULL, 0, 0)").bind(id, account, title, game, starts),
    ...playing ? [db.prepare('INSERT INTO entrants (cup, account, at) VALUES (?, ?, ?)').bind(id, account, now)] : [],
  ]);
  return id;
}

export async function enter(ask: Ask): Promise<null> {
  const { db, now, body } = ask;
  const { account } = await member(ask);
  const { id, host, state } = await cupIn(ask);
  refuse(state !== 'open', 'le iscrizioni sono chiuse');
  refuse(await db.prepare('SELECT 1 FROM blocks WHERE blocker = ? AND blocked = ?').bind(host, account).first() !== null, 'chi organizza non ti ha ammesso');
  if (!flag(body.wanted)) {
    await db.prepare('DELETE FROM entrants WHERE cup = ? AND account = ?').bind(id, account).run();
    return null;
  }
  await db.prepare(`INSERT OR IGNORE INTO entrants (cup, account, at) SELECT ?1, ?2, ?3 WHERE (SELECT COUNT(*) FROM entrants WHERE cup = ?1) < ${String(MOST_ENTRANTS)}`).bind(id, account, now).run();
  refuse(await db.prepare('SELECT 1 FROM entrants WHERE cup = ? AND account = ?').bind(id, account).first() === null, 'il torneo è al completo');
  return null;
}

interface Arbiter {
  readonly id: string;
  readonly game: GameName;
  readonly account: string;
  readonly role: Member['role'];
}

async function arbiter(ask: Ask): Promise<Arbiter> {
  const [{ id, host, game }, { account, role }] = await Promise.all([cupIn(ask), member(ask)]);
  if (host !== account && role !== 'moderator') throw new Refused(403, 'solo per chi organizza');
  return { id, game, account, role };
}

async function insistImpartial(db: D1Database, { id, account, role }: Omit<Arbiter, 'game'>): Promise<void> {
  if (role === 'moderator') return;
  const plays = await db.prepare('SELECT 1 FROM ties WHERE cup = ? AND (one = ? OR other = ?)').bind(id, account, account).first();
  refuse(plays !== null, 'il torneo è iniziato e ci giochi anche tu');
}

export async function expel(ask: Ask): Promise<null> {
  const { id } = await arbiter(ask);
  const { account } = await memberCalled(ask.db, ask.body.slug);
  await ask.db.prepare("DELETE FROM entrants WHERE cup = ? AND account = ? AND (SELECT state FROM cups WHERE id = entrants.cup) = 'open'").bind(id, account).run();
  return null;
}

export async function cancel(ask: Ask): Promise<null> {
  const { id, game, account, role } = await arbiter(ask);
  await callOff(ask, id, 'open');
  await insistImpartial(ask.db, { id, account, role });
  const { results } = await ask.db.prepare('SELECT code FROM ties WHERE cup = ? AND done = 0').bind(id).all<Pick<OpenTie, 'code'>>();
  await callOff(ask, id, 'playing');
  await Promise.all(results.map(({ code }) => concludeAt(ask, game, code)));
  return null;
}

export async function award(ask: Ask): Promise<null> {
  const { id, account, role } = await arbiter(ask);
  const [winner, loser] = await Promise.all([memberCalled(ask.db, ask.body.winner), memberCalled(ask.db, ask.body.loser)]);
  await insistImpartial(ask.db, { id, account, role });
  refuse(!await concede(ask, id, winner.account, loser.account), 'questa partita è già decisa');
  return null;
}

interface OwnTie {
  readonly opponent: string;
  readonly code: string;
  readonly at: number;
}

async function ownTie({ db }: Ask, id: string, own: string): Promise<OwnTie> {
  const found = await db.prepare('SELECT CASE one WHEN ?1 THEN other ELSE one END AS opponent, code, at FROM ties WHERE cup = ?2 AND done = 0 AND (one = ?1 OR other = ?1)').bind(own, id).first<OwnTie>();
  if (found === null) throw new Refused(404, 'non hai partite da giocare');
  return found;
}

export async function claim(ask: Ask): Promise<null> {
  const { env, now } = ask;
  const { account: own } = await member(ask);
  const { id, game } = await cupIn(ask);
  const { opponent, code, at } = await ownTie(ask, id, own);
  refuse(now < at + WALKOVER, 'aspetta ancora qualche minuto');
  const { account, since } = await roomsOf(env, game).table(code).holding();
  refuse(account !== opponent, account === null ? 'al tavolo si aspettano tutti e due' : 'al tavolo tocca a te');
  refuse(now < since + GONE, 'ha giocato da poco: aspetta ancora qualche minuto');
  refuse(!await passOver(ask, id, own, opponent), 'questa partita è già decisa');
  return null;
}

export async function retire(ask: Ask): Promise<null> {
  const { account } = await member(ask);
  const { id } = await cupIn(ask);
  const { opponent } = await ownTie(ask, id, account);
  await concede(ask, id, opponent, account);
  return null;
}

export async function withdraw(desk: Desk, account: string): Promise<void> {
  const { results } = await desk.db.prepare('SELECT cup, CASE one WHEN ?1 THEN other ELSE one END AS other FROM ties WHERE done = 0 AND (one = ?1 OR other = ?1)').bind(account).all<{ readonly cup: string; readonly other: string }>();
  for (const { cup: id, other } of results) await concede(desk, id, other, account);
}
