import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { dayOf, daysBefore } from './days.ts';
import type { EventRow, FeedbackRow, PlayRow, Rows } from './rows.ts';
import { SHARED } from './summary.ts';

const run = promisify(execFile);
const LARGEST = 256 * 1024 * 1024;
const LATEST_PLAYS = 150;
const LATEST_FEEDBACK = 5;
const LASTING: readonly EventRow['kind'][] = ['entered', 'returned', 'moved', 'familiar', 'signed', 'opened', 'found', 'started', 'hand', 'over', 'error', 'seconds'];
const PLAYED = ['people', 'seconds', 'ended'].map(count => `json_extract(data, '$.counts.${count}') AS ${count}`).join(', ');

async function query(statements: readonly string[]): Promise<unknown[][]> {
  const { stdout } = await run('node_modules/.bin/wrangler', ['d1', 'execute', 'DB', '--remote', '--json', '--command', statements.join('; ')], { maxBuffer: LARGEST });
  return (JSON.parse(stdout) as { readonly results: unknown[] }[]).map(({ results }) => results);
}

function quoted(words: readonly string[]): string {
  return words.map(word => `'${word}'`).join(', ');
}

function lasts({ kind, detail }: EventRow): boolean {
  return LASTING.includes(kind) || (kind === 'click' && SHARED.includes(detail));
}

let events: EventRow[] = [];

export async function read(): Promise<Rows> {
  const today = dayOf(Date.now());
  const since = daysBefore(today, 1);
  const last = events.at(-1);
  const [fresh, plays, feedback, enrolled] = await query([
    `SELECT id, at, day, view, page, device, kind, detail, value FROM events WHERE ${last === undefined ? `(day >= '${since}' OR kind IN (${quoted(LASTING)}) OR (kind = 'click' AND detail IN (${quoted(SHARED)})))` : `id > ${String(last.id)}`} ORDER BY id`,
    `SELECT id, at, view, page, device, ${PLAYED}, json_extract(data, '$.score') AS score FROM plays WHERE rowid > (SELECT max(rowid) FROM plays) - ${String(LATEST_PLAYS)}`,
    `SELECT id, at, game, text FROM feedback ORDER BY id DESC LIMIT ${String(LATEST_FEEDBACK)}`,
    'SELECT count(*) AS accounts FROM accounts',
  ]);
  if (fresh === undefined || plays === undefined || feedback === undefined || enrolled === undefined) throw new Error('the database did not answer every question');
  events = [...events, ...fresh as EventRow[]].filter(row => row.day >= since || lasts(row));
  return { events, plays: plays as PlayRow[], feedback: feedback as FeedbackRow[], accounts: (enrolled as [Pick<Rows, 'accounts'>])[0].accounts };
}
