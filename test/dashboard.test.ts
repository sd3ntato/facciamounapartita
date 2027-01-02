import assert from 'node:assert/strict';
import test from 'node:test';
import { render, renderFigures } from '../scripts/dashboard/render.ts';
import type { EventRow, PlayRow } from '../scripts/dashboard/rows.ts';
import { doingsByFigure, doingsBySource, sliceOf } from '../scripts/dashboard/journeys.ts';
import { daysAsked, wallMinute } from '../scripts/dashboard/days.ts';
import { aloneDuring, gamesDuring, googleOf, summarise, trendOf } from '../scripts/dashboard/summary.ts';
import { told as tellEvent } from '../scripts/dashboard/telling.ts';
import { CLOSEST, slotLabel, slotted, spanAt, tickEvery, WIDEST } from '../scripts/dashboard/zoom.ts';
import { GAMES } from '../src/game/kin.ts';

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
  const shown = summarise({ events: rows, plays: [PLAY] }, NOON, []);
  assert.deepEqual([shown.today.visits, shown.today.started, shown.today.over], [2, 1, 1]);
  assert.equal(shown.yesterday.visits, 2);
  assert.deepEqual(shown.sources, [{ name: 'link di un amico', today: 0, yesterday: 2, ever: 2 }, { name: 'Reddit', today: 2, yesterday: 0, ever: 2 }]);
  for (let zoom = WIDEST; zoom <= CLOSEST; zoom += 1) assert.equal(trendOf(rows, NOON, zoom, []).visits.reduce((sum, value) => sum + value, 0), 4);
  assert.deepEqual(trendOf(rows, NOON, WIDEST, []).visits, [2, 2]);
  assert.deepEqual(shown.feed.map(({ text }) => text).slice(0, 2), ['partita persa', 'partita vinta']);
});

test('a finished hand counts even when the game goes on, and a game of briscola is one hand', () => {
  const row = (id: number, page: string, kind: EventRow['kind'], value: number): EventRow => ({ id, at: NOON, day: '2026-12-23', view: String(id), page, device: 'telefono', kind, detail: '', value });
  const rows = [row(1, '/scala40#', 'hand', 1), row(2, '/scala40#', 'hand', 1), row(3, '/scala40#', 'over', 1), row(4, '/scopa#', 'hand', 2), row(5, '/scopa#', 'hand', 2), row(6, '/briscola#', 'over', 1)];
  const shown = summarise({ events: rows, plays: [] }, NOON, []);
  assert.deepEqual([shown.today.hands, shown.today.over], [4, 2]);
  assert.deepEqual(gamesDuring(rows, null).map(({ hands }) => hands), [2, 1, 1, ...GAMES.slice(3).map(() => 0)]);
});

test('the games are counted over today, yesterday, everything or the days chosen, both ends included', () => {
  const rows = ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-22', '2026-12-23'].map((day, id): EventRow => ({ id, at: NOON, day, view: String(id), page: '/scopa#', device: 'telefono', kind: 'started', detail: '', value: 1 }));
  const started = (asked: string): number | undefined => gamesDuring(rows, daysAsked(asked, '2026-12-23')).find(({ game }) => game === 'scopa')?.started;
  assert.deepEqual(['oggi', 'ieri', 'totale', '2026-12-21..2026-12-22'].map(started), [1, 2, 5, 3]);
  for (const wrong of ['', 'domani', '2026-12-22..2026-12-21']) assert.throws(() => started(wrong));
});

test('who opens a table they already sit at is not counted as a friend with a link', () => {
  const shown = summarise({ events: events([[2, 'a', 'entered', 'own-table'], [1, 'b', 'entered', 'own-table']]), plays: [] }, NOON, []);
  assert.deepEqual(shown.sources, [{ name: 'torna al suo tavolo', today: 2, yesterday: 0, ever: 2 }]);
});

test('what a visitor does is told under where they came from, across the pages of the same visit', () => {
  const row = (minutes: number, view: string, page: string, kind: EventRow['kind'], detail: string, value = 0): EventRow => ({ id: minutes, at: NOON - minutes * MINUTE, day: '2026-12-23', view, page, device: 'telefono', kind, detail, value });
  const rows = [
    row(91, 'a', '/scopa/regole', 'familiar', 'new'), row(90, 'a', '/scopa/regole', 'entered', 'www.google.com'), row(89, 'a', '/scopa/regole', 'seconds', '', 30),
    row(88, 'b', '/scopa#', 'moved', '/scopa/regole'), row(87, 'b', '/scopa#', 'started', ''), row(80, 'b', '/scopa#', 'over', 'vinta'), row(79, 'b', '/scopa#', 'seconds', '', 400),
    row(60, 'c', '/', 'entered', 'www.google.com'), row(59, 'c', '/', 'seconds', '', 5),
    row(10, 'd', '/solitario', 'entered', ''), row(9, 'd', '/solitario', 'click', 'solitaire-begun'),
    row(1, 'e', '/scopa#', 'moved', '/mai-vista'), row(0, 'e', '/scopa#', 'started', ''),
    row(-40, 'b', '/scopa#', 'returned', ''), row(-41, 'b', '/scopa#', 'started', ''),
  ];
  const none = { visits: 0, begun: 0 };
  assert.deepEqual(doingsBySource(rows, '2026-12-23', []).map(({ name, ever: { visits, begun, over, glanced, lasting }, landings, games }) => [name, { visits, begun, over, glanced, lasting }, landings, games]), [
    ['Google', { visits: 2, begun: 1, over: 1, glanced: 1, lasting: [1, 0, 0, 1, 0] }, [{ page: '/scopa/regole', today: { visits: 1, begun: 1 }, yesterday: none, ever: { visits: 1, begun: 1 } }, { page: '/', today: { visits: 1, begun: 0 }, yesterday: none, ever: { visits: 1, begun: 0 } }], [{ page: 'scopa', visits: 1 }]],
    ['non si sa', { visits: 1, begun: 1, over: 0, glanced: 0, lasting: [1, 0, 0, 0, 0] }, [{ page: '/solitario', today: { visits: 1, begun: 1 }, yesterday: none, ever: { visits: 1, begun: 1 } }], [{ page: 'solitaire', visits: 1 }]],
  ]);
  const { times, landings, games } = sliceOf(rows, wallMinute(NOON) - 90, 30, []);
  assert.deepEqual([times.visits, times.begun, landings, games], [1, 1, [{ page: '/scopa/regole', visits: 1, begun: 1 }], [{ page: 'scopa', visits: 1 }]]);
  const people = doingsByFigure(rows, '2026-12-23');
  assert.deepEqual(['visits', 'phones', 'computers', 'fresh'].map(wanted => people.find(({ name }) => name === wanted)?.ever.visits), [4, 4, 0, 1]);
});

test('what people write is never read as page code', () => {
  const html = render(summarise({ events: events([[1, 'a', 'elsewhere', 'shown']]), plays: [PLAY] }, NOON, []), { dailies: [{ game: 'spider-1', today: 2, yesterday: 1, ever: 9, won: 9, signed: 4 }], feedback: [{ id: 1, at: NOON, game: 'scopa', text: '<img src=x onerror=alert(1)>' }], taps: [{ game: 'burraco', device: 'telefono', plays: 9, picked: 4, several: 2, aimed: 1, still: 0 }], primers: [{ arm: 'shown', plays: 8, stuck: 1, ended: 5 }], hands: [{ row: 1, game: 'scopa', bots: 'medium', ended: 1, won: 1 }, { row: 2, game: 'scopa', bots: 'medium', ended: 1, won: 0 }, { row: 3, game: 'scopa', bots: 'medium', ended: 0, won: null }], reported: [{ at: 0, name: 'Anna', text: '<script>', reports: 1 }] }, [], '', '', '', '');
  assert.ok(html.includes('<th>Burraco, telefono</th><td>9</td><td>4</td><td>2</td><td>1</td><td>0</td>'));
  assert.ok(html.includes('<th>Spider, 1 seme</th><td>2</td><td>1</td><td>9</td><td>9</td><td>4</td>'));
  assert.ok(html.includes('<th>con</th><td>8</td><td>1</td><td>5</td>'));
  assert.ok(html.includes('<th>con</th><td>1</td><td>0</td><td>0</td>'));
  assert.ok(html.includes('<th>Scopa, medio</th><td>3</td><td>1</td><td>1</td><td>1</td>'));
  assert.ok(!html.includes('<img') && !html.includes('<small><b>'));
});

test('what follows the end of a game is counted once for each ending, and only when it comes after', () => {
  const rows = events([
    [9, 'a', 'click', 'next'], [8, 'a', 'elsewhere', 'shown'], [7, 'a', 'click', 'elsewhere-scopa'], [6, 'a', 'click', 'elsewhere-burraco'],
    [8, 'b', 'elsewhere', 'shown'], [7, 'b', 'click', 'next'], [6, 'b', 'click', 'share'],
    [8, 'c', 'elsewhere', 'hidden'], [7, 'd', 'click', 'next'],
    [8, 'e', 'elsewhere', 'shown'], [7, 'e', 'click', 'elsewhere-home'],
  ]);
  const shown = summarise({ events: rows, plays: [] }, NOON, []);
  assert.deepEqual(shown.wanderings, [{ arm: 'shown', endings: 3, left: 2, again: 1 }, { arm: 'hidden', endings: 1, left: 0, again: 0 }]);
  assert.deepEqual(summarise({ events: [], plays: [] }, NOON, []).wanderings, []);
});

test('who leaves between the hands of the next game does not count for the end before it', () => {
  const rows = events([[9, 'a', 'elsewhere', 'hidden'], [8, 'a', 'click', 'next'], [7, 'a', 'started', '1 persone, 1 bot'], [5, 'a', 'click', 'elsewhere-scopa']]);
  assert.deepEqual(summarise({ events: rows, plays: [] }, NOON, []).wanderings, [{ arm: 'hidden', endings: 1, left: 0, again: 1 }]);
});

test('who comes back from another day is counted apart from who is new or was here today', () => {
  const rows = events([[1500, 'y', 'familiar', 'week'], [9, 'a', 'familiar', 'new'], [8, 'b', 'familiar', 'today'], [7, 'c', 'familiar', 'yesterday'], [6, 'd', 'familiar', 'longer'], [5, 'a', 'signed', ''], [9, 'a', 'theme', 'dark'], [8, 'b', 'theme', 'light']]);
  const { today, yesterday } = summarise({ events: rows, plays: [] }, NOON, []);
  assert.deepEqual([today.fresh, today.back, today.signed, yesterday.fresh, yesterday.back], [1, 2, 1, 0, 1]);
  assert.deepEqual([today.dark, yesterday.dark], [1, null]);
  const { ever, since } = summarise({ events: rows, plays: [] }, NOON, []);
  assert.deepEqual([ever.fresh, ever.back, since], [1, 3, '2026-12-22']);
  assert.equal(summarise({ events: [], plays: [] }, NOON, []).today.back, null);
});

test('decks are counted by what is done with them, the most played first', () => {
  const rows = events([[1500, 'y', 'deck', 'played napoletane'], [9, 'a', 'deck', 'played siciliane-blu'], [8, 'b', 'deck', 'played siciliane-blu'], [7, 'b', 'deck', 'chosen siciliane-blu'], [6, 'c', 'deck', 'wanted siciliane-notte'], [5, 'd', 'deck', 'won siciliane-notte'], [4, 'd', 'deck', 'played <b>']]);
  assert.deepEqual(summarise({ events: rows, plays: [] }, NOON, []).decks, [
    { name: 'siciliane blu', played: 2, chosen: 1, wanted: 0, won: 0 },
    { name: 'napoletane classiche', played: 1, chosen: 0, wanted: 0, won: 0 },
    { name: 'siciliane notte', played: 0, chosen: 0, wanted: 1, won: 1 },
  ]);
});

test('browsers and screens are counted by day, a turned phone is the same phone, and nonsense is left out', () => {
  const rows = events([[1500, 'y', 'machine', 'safari iphone 390x844 390x664'], [9, 'a', 'machine', 'safari iphone 390x844 750x340'], [8, 'b', 'machine', 'chrome android 844x390 780x300'], [7, 'c', 'machine', 'mosaic amiga 1x1 1x1'], [6, 'd', 'machine', '<b>']]);
  const { browsers, screens, windows } = summarise({ events: rows, plays: [] }, NOON, []);
  assert.deepEqual(browsers, [{ name: 'Safari, iPhone', today: 1, yesterday: 1, ever: 2 }, { name: 'Chrome, Android', today: 1, yesterday: 0, ever: 1 }]);
  assert.deepEqual(screens, [{ name: 'telefono 390×844', today: 2, yesterday: 1, ever: 3 }]);
  assert.deepEqual(windows.map(({ name }) => name), ['telefono 390×664, verticale', 'telefono 750×340, orizzontale', 'telefono 780×300, orizzontale']);
  const halved = summarise({ events: rows.slice(0, 1).map(row => ({ ...row, device: 'computer', detail: 'chrome windows 1920x1080 948x951' })), plays: [] }, NOON, []);
  assert.deepEqual([halved.screens[0]?.name, halved.windows[0]?.name], ['computer 1920×1080', 'computer ~900×1000']);
});

test('the time played is the longest told by each visit at a table', () => {
  const told = (rows: readonly (readonly [string, string, number])[]): EventRow[] => rows.map(([view, page, value], id) => ({ id, at: NOON, day: '2026-12-23', view, page, device: 'telefono', kind: 'seconds', detail: '', value }));
  const shown = summarise({ events: told([['a', '/scopa#', 60], ['a', '/scopa#', 3700], ['b', '/briscola#', 200], ['c', '/scopa', 900]]), plays: [] }, NOON, []);
  assert.equal(shown.today.played, 3900);
  assert.ok(renderFigures(shown, { accounts: 0, profiles: 1 }, []).includes('<th>tempo di gioco</th><td>1 h 05</td><td>0 s</td><td>1 h 05</td>'));
});

test('only who is still looking counts as looking for an opponent', () => {
  const rows = events([
    [1.9, 'a', 'opened', 'search 2'], [1.9, 'a', 'seeking', 'start'], [1.8, 'b', 'seeking', 'start'], [1.7, 'b', 'seeking', 'stop'],
    [1.6, 'c', 'seeking', 'start'], [1.5, 'c', 'found', '4'], [1.4, 'd', 'seeking', 'start'], [1.3, 'd', 'moved', ''], [1.2, 'e', 'seeking', 'start'], [1.2, 'e', 'moved', ''],
  ]);
  const shown = summarise({ events: rows, plays: [] }, NOON, []);
  assert.deepEqual(shown.active.map(({ seeking }) => seeking), [true, false, false, false, true]);
  assert.equal(shown.today.searched, 1);
});

test('who closed the page is not active, who plays or came back is', () => {
  const rows = events([[1, 'gone', 'entered', ''], [0.5, 'gone', 'seconds', ''], [1.5, 'back', 'seconds', ''], [0.5, 'back', 'click', 'order'], [1, 'reader', 'entered', ''], [5, 'old', 'entered', '']]);
  const report = { ...PLAY, view: 'quit', at: NOON - 31_000 };
  const quit = events([[0.5, 'quit', 'seconds', '']]);
  const { active } = summarise({ events: [...rows, ...quit], plays: [PLAY, report] }, NOON, []);
  assert.deepEqual(active.map(({ page, play }) => [page, play?.view]), [['/scopa#', undefined], ['/scopa#', undefined], ['/briscola#', 'c']]);
});

test('who changes page is still active, and a game left behind is not still being played', () => {
  const rows = events([[0.18, 'm', 'seconds', ''], [0.17, 'm', 'moved', '/scopa']]);
  const { active } = summarise({ events: rows, plays: [{ ...PLAY, view: 'm', at: NOON - 20_000 }] }, NOON, []);
  assert.deepEqual(active, [{ page: '/scopa#', play: null, seeking: false }]);
});

test('a game started by two people across two bars is one game', () => {
  const rows = events([[31, 'a', 'started', ''], [29, 'b', 'started', '']]);
  assert.equal(trendOf(rows, NOON, 6, []).started.reduce((sum, value) => sum + value, 0), 1);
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

test('a game counts who opened it from outside or from another page, once per opening and by device', () => {
  const at = (id: number, view: string, page: string, kind: EventRow['kind'], detail: string, device: EventRow['device']): EventRow => ({ id, at: NOON, day: '2026-12-23', view, page, device, kind, detail, value: kind === 'started' ? 1 : 0 });
  const rows = [
    at(1, 'a', '/', 'entered', '', 'telefono'), at(2, 'b', '/scopa', 'moved', '/', 'telefono'), at(3, 'c', '/scopa/regole', 'moved', '/scopa', 'telefono'),
    at(4, 'd', '/scopa#', 'entered', '', 'tablet'), at(5, 'e', '/scopa#', 'moved', '/scopa', 'computer'), at(6, 'f', '/briscola', 'moved', '/scopa', 'computer'),
    at(7, 'b', '/scopa#', 'started', '', 'telefono'), at(8, 'f', '/briscola#', 'started', '', 'computer'), at(9, 'a', '/', 'familiar', 'new', 'telefono'),
    at(10, 'g', '/burraco', 'moved', '/tornei', 'telefono'), at(11, 'h', '/', 'moved', '/tornei', 'telefono'),
  ];
  const all = summarise({ events: rows, plays: [] }, NOON, []).today;
  const scopa = summarise({ events: rows, plays: [] }, NOON, ['scopa']).today;
  assert.deepEqual([all.visits, all.phones, all.computers, all.tablets, all.started, all.fresh], [2, 1, 0, 1, 2, 1]);
  assert.equal(summarise({ events: rows, plays: [] }, NOON, ['scopa', 'briscola']).today.visits, 2);
  assert.deepEqual([scopa.visits, scopa.phones, scopa.computers, scopa.tablets, scopa.started, scopa.fresh], [2, 1, 0, 1, 1, null]);
  assert.deepEqual([all.trained, scopa.trained], [1, 0]);
});

test('who plays across midnight visits on both days, and each day counts only its own time', () => {
  const at = (id: number, day: string, kind: EventRow['kind'], value: number): EventRow => ({ id, at: NOON, day, view: 'a', page: '/scala40#', device: 'computer', kind, detail: '', value });
  const { today, yesterday, ever } = summarise({ events: [at(1, '2026-12-22', 'entered', 0), at(2, '2026-12-22', 'seconds', 600), at(3, '2026-12-23', 'over', 1), at(4, '2026-12-23', 'seconds', 1500)], plays: [] }, NOON, []);
  assert.deepEqual([today.visits, today.computers, today.played], [1, 1, 900]);
  assert.deepEqual([yesterday.visits, yesterday.played], [1, 600]);
  assert.deepEqual([ever.visits, ever.played], [1, 1500]);
});

test('who opens the page again after half an hour visits again, who reloads or goes back does not', () => {
  const at = (id: number, minutes: number, view: string, page: string, kind: EventRow['kind']): EventRow => ({ id, at: NOON + minutes * MINUTE, day: '2026-12-23', view, page, device: 'telefono', kind, detail: '', value: 0 });
  const rows = [
    at(1, 0, 'a', '/', 'entered'), at(2, 1, 'b', '/scopa#', 'moved'), at(3, 40, 'b', '/scopa#', 'seconds'), at(4, 40.02, 'c', '/', 'returned'),
    at(5, 41, 'c', '/', 'seconds'), at(6, 41.01, 'd', '/', 'returned'), at(7, 100, 'e', '/scopa#', 'returned'),
  ];
  assert.equal(summarise({ events: rows, plays: [] }, NOON, []).today.visits, 2);
  assert.equal(trendOf(rows, NOON, WIDEST, []).visits.reduce((sum, value) => sum + value, 0), 2);
});

test('the daily challenge and the invitations are told whatever the size of the table', () => {
  assert.deepEqual(['daily 2', 'daily 4', 'invite 4'].map(detail => tellEvent({ kind: 'opened', detail })), ['apre la sfida del giorno', 'apre la sfida del giorno', 'invita un amico, in 4']);
});

test('solitaires are counted when they begin and when they are won', () => {
  const rows = events([[1500, 'a', 'click', 'spider-begun'], [9, 'b', 'click', 'spider-begun'], [1, 'b', 'click', 'spider-won'], [1, 'b', 'click', 'share']]);
  const spider = (asked: string): number[] => aloneDuring(rows, daysAsked(asked, '2026-12-23')).filter(({ name }) => name === 'spider').flatMap(({ begun, won }) => [begun, won]);
  assert.deepEqual(['oggi', 'ieri', 'totale'].map(spider), [[1, 1], [1, 0], [2, 1]]);
});

test('an error of the browser itself is not counted as one of ours', () => {
  const rows = events([[2, 'a', 'error', 'Uncaught Error: Error invoking postMessage: Java object is gone'], [1, 'a', 'error', 'Uncaught Error: #pot .chips is not on the table']]);
  assert.equal(summarise({ events: rows, plays: [] }, NOON, []).today.errors, 1);
});

test('the Google chart holds as many arrivals as the table, at every zoom', () => {
  const rows = events([[1500, 'y', 'entered', 'www.google.com'], [40, 'a', 'entered', 'www.google.it'], [30, 'b', 'entered', 'www.reddit.com'], [20, 'a', 'moved', '/']]);
  const counted = summarise({ events: rows, plays: [] }, NOON, []).sources.find(({ name }) => name === 'Google');
  assert.deepEqual(googleOf(rows, NOON, WIDEST, []).values, [1, 1]);
  for (let zoom = WIDEST; zoom <= CLOSEST; zoom += 1) assert.equal(googleOf(rows, NOON, zoom, []).values.reduce((sum, value) => sum + value, 0), counted?.ever);
});

test('asking for one game narrows the charts, the sources and the popup to it', () => {
  const row = (id: number, minutes: number, view: string, page: string, kind: EventRow['kind'], detail: string): EventRow => ({ id, at: NOON - minutes * MINUTE, day: '2026-12-23', view, page, device: 'telefono', kind, detail, value: 1 });
  const rows = [
    row(1, 50, 'a', '/stoppa/regole', 'entered', 'www.google.com'), row(2, 49, 'b', '/scopa', 'entered', 'www.google.com'), row(3, 48, 'c', '/', 'entered', 'www.reddit.com'),
    row(4, 47, 'd', '/stoppa', 'moved', '/'), row(5, 46, 'd', '/stoppa#', 'started', ''), row(6, 45, 'b', '/scopa#', 'started', ''),
  ];
  const shown = summarise({ events: rows, plays: [] }, NOON, ['stoppa']);
  const { visits, started } = trendOf(rows, NOON, WIDEST, ['stoppa']);
  assert.deepEqual([visits, started, googleOf(rows, NOON, WIDEST, ['stoppa']).values], [[2], [1], [1]]);
  assert.deepEqual([shown.ever.visits, shown.sources.map(({ name, ever }) => [name, ever])], [2, [['Google', 1]]]);
  assert.deepEqual(doingsBySource(rows, '2026-12-23', ['stoppa']).map(({ name, ever }) => [name, ever.visits, ever.begun]), [['Google', 1, 0]]);
  const { times, landings, games } = sliceOf(rows, wallMinute(NOON) - 60, 60, ['stoppa']);
  assert.deepEqual([times.visits, times.begun, landings.map(({ page }) => page), games.map(({ page }) => page)], [2, 1, ['/stoppa/regole', '/'], ['stoppa']]);
});
