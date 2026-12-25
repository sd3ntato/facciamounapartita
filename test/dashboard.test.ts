import assert from 'node:assert/strict';
import test from 'node:test';
import { render } from '../scripts/dashboard/render.ts';
import type { EventRow, PlayRow } from '../scripts/dashboard/rows.ts';
import { wallMinute } from '../scripts/dashboard/days.ts';
import { summarise, trendOf } from '../scripts/dashboard/summary.ts';
import { CLOSEST, slotLabel, slotted, spanAt, tickEvery, WIDEST } from '../scripts/dashboard/zoom.ts';

const NOON = Date.parse('2026-12-23T12:00:00+01:00');
const MINUTE = 60_000;

function events(rows: readonly (readonly [number, string, EventRow['kind'], string])[]): EventRow[] {
  return rows.map(([minutes, view, kind, detail], id) => ({ id, at: NOON - minutes * MINUTE, day: minutes > 720 ? '2026-12-22' : '2026-12-23', view, page: '/scopa#', device: 'telefono', kind, detail, value: kind === 'started' || kind === 'over' ? 2 : 0 }));
}

const PLAY: PlayRow = { id: 'p', at: NOON - 1000, view: 'c', page: '/briscola#', device: 'computer', people: 1, seconds: 125, ended: 0, score: '<b>' };

test('a game between two people is counted once, and yesterday is the whole day', () => {
  const rows = events([
    [1500, 'y', 'entered', ''], [1400, 'z', 'entered', ''],
    [40, 'a', 'entered', 'www.reddit.com'], [39, 'b', 'entered', 'com.reddit.frontpage'],
    [30, 'a', 'started', '2 persone, 0 bot'], [30, 'b', 'started', '2 persone, 0 bot'],
    [1, 'a', 'over', 'vinta'], [1, 'b', 'over', 'persa'],
  ]);
  const shown = summarise({ events: rows, plays: [PLAY] }, NOON);
  assert.deepEqual([shown.today.visits, shown.today.started, shown.today.over], [2, 1, 1]);
  assert.equal(shown.yesterday.visits, 2);
  assert.deepEqual(shown.sources, [{ name: 'Reddit', visits: 2 }]);
  for (let zoom = WIDEST; zoom <= CLOSEST; zoom += 1) assert.equal(trendOf(rows, NOON, zoom).visits.reduce((sum, value) => sum + value, 0), 4);
  assert.deepEqual(trendOf(rows, NOON, WIDEST).visits, [2, 2]);
  assert.deepEqual(shown.feed.map(({ text }) => text).slice(0, 2), ['partita persa', 'partita vinta']);
});

test('what people write is never read as page code', () => {
  const html = render(summarise({ events: [], plays: [PLAY] }, NOON), { feedback: [{ id: 1, at: NOON, game: 'scopa', text: '<img src=x onerror=alert(1)>' }], accounts: 0 }, '');
  assert.ok(!html.includes('<img') && !html.includes('<small><b>'));
});

test('who comes back from another day is counted apart from who is new or was here today', () => {
  const rows = events([[1500, 'y', 'familiar', 'week'], [9, 'a', 'familiar', 'new'], [8, 'b', 'familiar', 'today'], [7, 'c', 'familiar', 'yesterday'], [6, 'd', 'familiar', 'longer'], [5, 'a', 'signed', '']]);
  const { today, yesterday } = summarise({ events: rows, plays: [] }, NOON);
  assert.deepEqual([today.fresh, today.back, today.signed, yesterday.fresh, yesterday.back], [1, 2, 1, 0, 1]);
  const { ever, since } = summarise({ events: rows, plays: [] }, NOON);
  assert.deepEqual([ever.fresh, ever.back, since], [1, 3, '2026-12-22']);
  assert.equal(summarise({ events: [], plays: [] }, NOON).today.back, null);
});

test('the time played is the longest told by each visit at a table', () => {
  const told = (rows: readonly (readonly [string, string, number])[]): EventRow[] => rows.map(([view, page, value], id) => ({ id, at: NOON, day: '2026-12-23', view, page, device: 'telefono', kind: 'seconds', detail: '', value }));
  const shown = summarise({ events: told([['a', '/scopa#', 60], ['a', '/scopa#', 3700], ['b', '/briscola#', 200], ['c', '/scopa', 900]]), plays: [] }, NOON);
  assert.equal(shown.today.played, 3900);
  assert.ok(render(shown, { feedback: [], accounts: 0 }, '').includes('<th>tempo di gioco</th><td>1 h 05</td><td>0 s</td><td>1 h 05</td>'));
});

test('only who is still looking counts as looking for an opponent', () => {
  const rows = events([
    [1.9, 'a', 'opened', 'search 2'], [1.9, 'a', 'seeking', 'start'], [1.8, 'b', 'seeking', 'start'], [1.7, 'b', 'seeking', 'stop'],
    [1.6, 'c', 'seeking', 'start'], [1.5, 'c', 'found', '4'], [1.4, 'd', 'seeking', 'start'], [1.3, 'd', 'moved', ''], [1.2, 'e', 'seeking', 'start'], [1.2, 'e', 'moved', ''],
  ]);
  const shown = summarise({ events: rows, plays: [] }, NOON);
  assert.deepEqual(shown.active.map(({ seeking }) => seeking), [true, false, false, false, true]);
  assert.equal(shown.today.searched, 1);
});

test('who closed the page is not active, who plays or came back is', () => {
  const rows = events([[1, 'gone', 'entered', ''], [0.5, 'gone', 'seconds', ''], [1.5, 'back', 'seconds', ''], [0.5, 'back', 'click', 'order'], [1, 'reader', 'entered', ''], [5, 'old', 'entered', '']]);
  const report = { ...PLAY, view: 'quit', at: NOON - 31_000 };
  const quit = events([[0.5, 'quit', 'seconds', '']]);
  const { active } = summarise({ events: [...rows, ...quit], plays: [PLAY, report] }, NOON);
  assert.deepEqual(active.map(({ page, play }) => [page, play?.view]), [['/scopa#', undefined], ['/scopa#', undefined], ['/briscola#', 'c']]);
});

test('who changes page is still active, and a game left behind is not still being played', () => {
  const rows = events([[0.18, 'm', 'seconds', ''], [0.17, 'm', 'moved', '/scopa']]);
  const { active } = summarise({ events: rows, plays: [{ ...PLAY, view: 'm', at: NOON - 20_000 }] }, NOON);
  assert.deepEqual(active, [{ page: '/scopa#', play: null, seeking: false }]);
});

test('a game started by two people across two bars is one game', () => {
  const rows = events([[31, 'a', 'started', ''], [29, 'b', 'started', '']]);
  assert.equal(trendOf(rows, NOON, 6).started.reduce((sum, value) => sum + value, 0), 1);
});

test('every zoom keeps the whole history and only changes how long a bar is, also when the clocks change', () => {
  const first = wallMinute(Date.parse('2027-03-27T23:30:00+01:00'));
  const last = wallMinute(Date.parse('2027-03-30T10:00:00+02:00'));
  const spans = Array.from({ length: CLOSEST - WIDEST + 1 }, (_, step) => spanAt(first, last, WIDEST + step));
  for (const [step, span] of spans.entries()) {
    assert.equal(span.from, Math.floor(first / 1440) * 1440);
    assert.ok(span.from + span.count * span.slot > last && span.from + (span.count - 1) * span.slot <= last);
    assert.ok(step === 0 || span.slot < (spans[step - 1]?.slot ?? 0));
    assert.ok(tickEvery(span, 4) >= 4);
  }
  const halves = spanAt(first, last, WIDEST + 1);
  assert.deepEqual([slotLabel(halves, 0), slotLabel(halves, 1)], ['27 mar, 00:00–12:00', '27 mar, 12:00–00:00']);
  assert.deepEqual(slotted(halves, [{ minute: first, weight: 1 }]), [0, 1, 0, 0, 0, 0, 0]);
});
