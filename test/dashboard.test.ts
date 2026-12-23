import assert from 'node:assert/strict';
import test from 'node:test';
import { render } from '../scripts/dashboard/render.ts';
import type { EventRow, PlayRow } from '../scripts/dashboard/rows.ts';
import { summarise } from '../scripts/dashboard/summary.ts';

const NOON = Date.parse('2026-12-23T12:00:00+01:00');
const MINUTE = 60_000;

function events(rows: readonly (readonly [number, string, EventRow['kind'], string])[]): EventRow[] {
  return rows.map(([minutes, view, kind, detail], id) => ({ id, at: NOON - minutes * MINUTE, day: minutes > 720 ? '2026-12-22' : '2026-12-23', view, page: '/scopa#', device: 'telefono', kind, detail }));
}

const PLAY: PlayRow = { id: 'p', at: NOON - 1000, view: 'c', page: '/briscola#', device: 'computer', people: 1, seconds: 125, ended: 0, score: '<b>' };

test('a game between two people is counted once, and yesterday only up to this time', () => {
  const rows = events([
    [1500, 'y', 'entered', ''], [1400, 'z', 'entered', ''],
    [40, 'a', 'entered', 'www.reddit.com'], [39, 'b', 'entered', 'com.reddit.frontpage'],
    [30, 'a', 'started', '2 persone, 0 bot'], [30, 'b', 'started', '2 persone, 0 bot'],
    [1, 'a', 'over', 'vinta'], [1, 'b', 'over', 'persa'],
  ]);
  const shown = summarise({ events: rows, plays: [PLAY] }, NOON);
  assert.deepEqual(shown.today, { visits: 2, started: 1, over: 1 });
  assert.equal(shown.yesterday.visits, 1);
  assert.deepEqual(shown.sources, [{ name: 'Reddit', visits: 2 }]);
  assert.equal(shown.visits[22], 2);
  assert.deepEqual(shown.feed.map(({ text }) => text).slice(0, 2), ['partita persa', 'partita vinta']);
});

test('what people write is never read as page code', () => {
  const html = render(summarise({ events: [], plays: [PLAY] }, NOON), [{ id: 1, at: NOON, game: 'scopa', text: '<img src=x onerror=alert(1)>' }]);
  assert.ok(!html.includes('<img') && !html.includes('<small><b>'));
});

test('only who is still looking counts as looking for an opponent', () => {
  const rows = events([[1.9, 'a', 'opened', 'search 2'], [1.8, 'b', 'opened', 'search 2'], [1.7, 'b', 'click', 'unseek'], [1.6, 'c', 'opened', 'search 4'], [1.5, 'c', 'found', '4'], [1.4, 'd', 'opened', 'ai 2']]);
  const shown = summarise({ events: rows, plays: [] }, NOON);
  assert.deepEqual(shown.active.map(({ seeking }) => seeking), [true, false, false, false]);
  assert.equal(shown.searched, 3);
});

test('who closed the page is not active, who plays or came back is', () => {
  const rows = events([[1, 'gone', 'entered', ''], [0.5, 'gone', 'seconds', ''], [1.5, 'back', 'seconds', ''], [0.5, 'back', 'click', 'order'], [1, 'reader', 'entered', ''], [5, 'old', 'entered', '']]);
  const report = { ...PLAY, view: 'quit', at: NOON - 31_000 };
  const quit = events([[0.5, 'quit', 'seconds', '']]);
  const { active } = summarise({ events: [...rows, ...quit], plays: [PLAY, report] }, NOON);
  assert.deepEqual(active.map(({ page, play }) => [page, play?.view]), [['/scopa#', undefined], ['/scopa#', undefined], ['/briscola#', 'c']]);
});
