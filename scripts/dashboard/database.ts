import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { dayOf, daysBefore } from './days.ts';
import { SOLITAIRES } from '../../src/solitaire/puzzle.ts';
import type { DailyRow, EventRow, FeedbackRow, HandRow, PlayRow, PrimerRow, ReportRow, Rows, TapRow } from './rows.ts';
import { ALONE, FOLLOWED, SHARED } from './summary.ts';

const run = promisify(execFile);
const LARGEST = 256 * 1024 * 1024;
const LATEST_PLAYS = 50;
const SELDOM = 10 * 60_000;
const LATEST_FEEDBACK = 5;
const LASTING: readonly EventRow['kind'][] = ['entered', 'returned', 'moved', 'familiar', 'theme', 'machine', 'signed', 'opened', 'found', 'started', 'hand', 'over', 'error', 'seconds', 'elsewhere', 'deck'];
const PRESSED = [...SHARED, ...FOLLOWED, ...ALONE.flatMap(({ begun, won }) => [begun, won])];
const PLAYED = ['people', 'seconds', 'ended'].map(count => `json_extract(data, '$.counts.${count}') AS ${count}`).join(', ');

const TAPS = `SELECT rtrim(ltrim(page, '/'), '#') AS game, device, count(*) AS plays, ${['picked', 'several', 'aimed'].map(count => `sum(json_extract(data, '$.counts.${count}') > 0) AS ${count}`).join(', ')}, sum(json_extract(data, '$.counts.dragged') = 0) AS still FROM plays WHERE day >= date('now', '-30 day') AND page IN ('/scala40#', '/burraco#') AND json_extract(data, '$.counts.picked') IS NOT NULL GROUP BY page, device ORDER BY page DESC, device DESC`;

const PRIMERS = "SELECT e.detail AS arm, count(*) AS plays, sum(coalesce(json_extract(p.data, '$.counts.moves'), 0) < 2) AS stuck, sum(coalesce(json_extract(p.data, '$.counts.ended'), 0)) AS ended FROM events e LEFT JOIN plays p ON p.rowid = (SELECT min(rowid) FROM plays WHERE view = e.view) WHERE e.kind = 'primer' AND e.detail IN ('shown', 'hidden') GROUP BY e.detail ORDER BY e.detail DESC";

async function query(statements: readonly string[]): Promise<unknown[][]> {
  const { stdout } = await run('node_modules/.bin/wrangler', ['d1', 'execute', 'DB', '--remote', '--json', '--command', statements.join('; ')], { maxBuffer: LARGEST });
  return (JSON.parse(stdout) as { readonly results: unknown[] }[]).map(({ results }) => results);
}

function quoted(words: readonly string[]): string {
  return words.map(word => `'${word}'`).join(', ');
}

function lasts({ kind, detail }: EventRow): boolean {
  return LASTING.includes(kind) || (kind === 'click' && PRESSED.includes(detail));
}

type Slow = Pick<Rows, 'dailies' | 'taps' | 'primers' | 'reported' | 'accounts' | 'profiles'>;

const SLOW = [
  'SELECT count(*) AS accounts, (SELECT count(*) FROM profiles) AS profiles FROM accounts',
  TAPS,
  PRIMERS,
  'SELECT p.at, a.name, p.text, count(*) AS reports FROM reports r JOIN posts p ON p.id = r.post AND p.cleared = 0 JOIN profiles a ON a.account = p.account GROUP BY p.id UNION ALL SELECT max(c.at), CASE WHEN c.cup IS NULL THEN \'giocatore\' ELSE \'torneo\' END, COALESCE(a.name, t.title), count(*) FROM complaints c LEFT JOIN profiles a ON a.account = c.player LEFT JOIN cups t ON t.id = c.cup GROUP BY c.player, c.cup ORDER BY reports DESC',
];

let events: EventRow[] = [];
let hands: HandRow[] = [];
let slow: Slow | null = null;
let slowly = 0;

async function readSlow(): Promise<Slow> {
  const today = dayOf(Date.now());
  const [enrolled, taps, primers, reported, dailies] = await query([...SLOW, `SELECT game, sum(day = '${today}') AS today, sum(day = '${daysBefore(today, 1)}') AS yesterday, count(*) AS ever, sum(margin > 0 OR game IN (${quoted(SOLITAIRES)})) AS won, sum(name IS NOT NULL OR account IS NOT NULL) AS signed FROM results GROUP BY game ORDER BY ever DESC`]);
  if (enrolled === undefined || taps === undefined || primers === undefined || reported === undefined || dailies === undefined) throw new Error('the database did not answer every question');
  return { dailies: dailies as DailyRow[], taps: taps as TapRow[], primers: primers as PrimerRow[], reported: reported as ReportRow[], ...(enrolled as [Pick<Rows, 'accounts' | 'profiles'>])[0] };
}

async function lately(): Promise<Slow> {
  if (slow !== null && Date.now() - slowly < SELDOM) return slow;
  slow = await readSlow();
  slowly = Date.now();
  return slow;
}

export async function read(): Promise<Rows> {
  const today = dayOf(Date.now());
  const since = daysBefore(today, 1);
  const last = events.at(-1);
  const [seldom, [fresh, plays, feedback, played]] = await Promise.all([lately(), query([
    `SELECT id, at, day, view, page, device, kind, detail, value FROM events WHERE ${last === undefined ? `(day >= '${since}' OR kind IN (${quoted(LASTING)}) OR (kind = 'click' AND detail IN (${quoted(PRESSED)})))` : `id > ${String(last.id)}`} ORDER BY id`,
    `SELECT id, at, view, page, device, ${PLAYED}, json_extract(data, '$.score') AS score FROM plays WHERE rowid > (SELECT max(rowid) FROM plays) - ${String(LATEST_PLAYS)}`,
    `SELECT id, at, game, text FROM feedback ORDER BY id DESC LIMIT ${String(LATEST_FEEDBACK)}`,
    `SELECT rowid AS row, game, bots, ended, won FROM hands WHERE rowid > ${String(hands.at(-1)?.row ?? 0)} AND people = 1 ORDER BY rowid`,
  ])]);
  if (fresh === undefined || plays === undefined || feedback === undefined || played === undefined) throw new Error('the database did not answer every question');
  events = [...events, ...fresh as EventRow[]].filter(row => row.day >= since || lasts(row));
  hands = [...hands, ...played as HandRow[]];
  return { events, hands, plays: plays as PlayRow[], feedback: feedback as FeedbackRow[], ...seldom };
}
