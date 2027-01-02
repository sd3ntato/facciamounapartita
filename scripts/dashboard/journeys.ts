import type { EventRow } from './rows.ts';
import { daysBefore, wallMinute } from './days.ts';
import type { GameName } from '../../src/game/rules.ts';
import { ALONE, among, arrivalsAmong, type Figures, gameOf, gamesDuring, SHARED, sourceOf } from './summary.ts';
import { comebacks } from './visits.ts';

const PAUSE = 30 * 60_000;
const COMMONEST = 3;
export const UNTIL = [10, 60, 300, 900, Infinity] as const;
export interface Landed {
  readonly visits: number;
  readonly begun: number;
}

export interface Landing {
  readonly page: string;
  readonly today: Landed;
  readonly yesterday: Landed;
  readonly ever: Landed;
}

export interface Times {
  readonly visits: number;
  readonly begun: number;
  readonly over: number;
  readonly glanced: number;
  readonly lasting: readonly number[];
}

export interface Frequent {
  readonly page: string;
  readonly visits: number;
}

export interface Doings {
  readonly name: string;
  readonly today: Times;
  readonly yesterday: Times;
  readonly ever: Times;
  readonly landings: readonly Landing[];
  readonly games: readonly Frequent[];
}

export interface Slice {
  readonly times: Times;
  readonly landings: readonly (Frequent & Landed)[];
  readonly games: readonly Frequent[];
}

interface Journey {
  readonly entry: EventRow;
  readonly source: string;
  readonly landing: string;
  readonly day: string;
  readonly events: EventRow[];
}

interface Travelled extends Omit<Journey, 'events'> {
  readonly events: readonly EventRow[];
  readonly pages: number;
}

function pathOf(page: string): string {
  return page.replace(/#$/u, '');
}

function journeysIn(events: readonly EventRow[], back: ReadonlySet<number>, games: readonly GameName[]): Travelled[] {
  const journeys: Journey[] = [];
  const owners = new Map<string, Journey>();
  const early = new Map<string, EventRow[]>();
  const latest = new Map<string, { readonly view: string; readonly at: number }>();
  for (const row of events) {
    const { at, day, detail, device, kind, page, view } = row;
    if (back.has(row.id) || !owners.has(view)) {
      const before = latest.get(`${device} ${pathOf(kind === 'moved' ? detail : page)}`);
      const previous = before === undefined || at - before.at > PAUSE ? undefined : owners.get(before.view);
      if (kind === 'entered' || back.has(row.id)) {
        const journey = { entry: row, source: sourceOf(row), landing: pathOf(page), day, events: early.get(view) ?? [] };
        journeys.push(journey);
        owners.set(view, journey);
      } else if ((kind === 'moved' || kind === 'returned') && previous !== undefined) owners.set(view, previous);
    }
    const owner = owners.get(view);
    if (owner === undefined) early.set(view, [...early.get(view) ?? [], row]);
    else owner.events.push(row);
    latest.set(`${device} ${pathOf(page)}`, { view, at });
  }
  return journeys.map(journey => ({ ...journey, events: among(journey.events, games), pages: new Set(journey.events.map(({ page }) => pathOf(page))).size }));
}

function begins({ kind, detail }: EventRow): boolean {
  return kind === 'started' || (kind === 'click' && ALONE.some(({ begun }) => begun === detail));
}

function ends({ kind, detail }: EventRow): boolean {
  return kind === 'over' || (kind === 'click' && ALONE.some(({ won }) => won === detail));
}

function gameBegun({ kind, detail, page }: EventRow): string {
  return kind === 'started' ? gameOf(page) : ALONE.find(({ begun }) => begun === detail)?.name ?? '';
}

function secondsIn({ events }: Travelled): number {
  const views = new Map<string, number>();
  for (const { kind, value, view } of events) if (kind === 'seconds') views.set(view, Math.max(views.get(view) ?? 0, value));
  return [...views.values()].reduce((sum, seconds) => sum + seconds, 0);
}

function timesOf(journeys: readonly Travelled[]): Times {
  const count = (wanted: (journey: Travelled) => boolean): number => journeys.filter(wanted).length;
  const lengths = journeys.map(secondsIn);
  return {
    visits: journeys.length,
    begun: count(({ events }) => events.some(begins)),
    over: count(({ events }) => events.some(ends)),
    glanced: count(({ events, pages }) => !events.some(begins) && pages === 1),
    lasting: UNTIL.map((until, index) => lengths.filter(seconds => seconds < until && seconds >= (UNTIL[index - 1] ?? 0)).length),
  };
}

function frequent(pages: readonly string[]): Frequent[] {
  return [...new Set(pages)].map(page => ({ page, visits: pages.filter(other => other === page).length })).sort((a, b) => b.visits - a.visits).slice(0, COMMONEST);
}

function landedOf(journeys: readonly Travelled[]): Landed {
  return { visits: journeys.length, begun: journeys.filter(({ events }) => events.some(begins)).length };
}

function doingsIn(name: string, journeys: readonly Travelled[], today: string): Doings {
  const yesterday = daysBefore(today, 1);
  const on = (wanted: string): Travelled[] => journeys.filter(({ day }) => day === wanted);
  const landings = [...new Set(journeys.map(({ landing }) => landing))].map((page): Landing => {
    const from = (some: readonly Travelled[]): Landed => landedOf(some.filter(({ landing }) => landing === page));
    return { page, today: from(on(today)), yesterday: from(on(yesterday)), ever: from(journeys) };
  });
  return {
    name,
    today: timesOf(on(today)),
    yesterday: timesOf(on(yesterday)),
    ever: timesOf(journeys),
    landings: landings.sort((a, b) => b.ever.visits - a.ever.visits),
    games: frequent(journeys.flatMap(({ events }) => [...new Set(events.filter(begins).map(gameBegun))])),
  };
}

const KINDS: readonly (readonly [keyof Figures, (row: EventRow) => boolean])[] = [
  ['visits', () => true],
  ['phones', ({ device }) => device === 'telefono'],
  ['computers', ({ device }) => device === 'computer'],
  ['tablets', ({ device }) => device === 'tablet'],
  ['fresh', ({ kind, detail }) => kind === 'familiar' && detail === 'new'],
  ['back', ({ kind, detail }) => kind === 'familiar' && detail !== 'new' && detail !== 'today'],
  ['dark', ({ kind, detail }) => kind === 'theme' && detail === 'dark'],
  ['signed', ({ kind }) => kind === 'signed'],
  ['shared', ({ kind, detail }) => kind === 'click' && SHARED.includes(detail)],
];

export function doingsBySource(events: readonly EventRow[], today: string, games: readonly GameName[]): Doings[] {
  const landed = new Set(among(events, games));
  const journeys = journeysIn(events, new Set(), games).filter(({ entry }) => landed.has(entry));
  return [...new Set(journeys.map(({ source }) => source))].map(name => doingsIn(name, journeys.filter(({ source }) => source === name), today));
}

export function doingsByFigure(events: readonly EventRow[], today: string): Doings[] {
  const journeys = journeysIn(events, comebacks(events), []);
  return KINDS.map(([name, wanted]) => doingsIn(name, journeys.filter(journey => journey.events.some(wanted)), today));
}

export function sliceOf(events: readonly EventRow[], from: number, minutes: number, games: readonly GameName[]): Slice {
  const during = (minute: number): boolean => minute >= from && minute < from + minutes;
  const all = journeysIn(events, comebacks(events), games);
  const journeys = arrivalsAmong(events, games).filter(({ at }) => during(wallMinute(at))).flatMap(row => all.filter(journey => journey.events.includes(row)));
  const landings = [...new Set(journeys.map(({ landing }) => landing))].map(page => ({ page, ...landedOf(journeys.filter(({ landing }) => landing === page)) }));
  const begun = gamesDuring(among(events, games).filter(({ at }) => during(wallMinute(at))), null).filter(({ started }) => started > 0);
  return {
    times: timesOf(journeys),
    landings: landings.sort((a, b) => b.visits - a.visits),
    games: begun.map(({ game, started }) => ({ page: game, visits: started })).sort((a, b) => b.visits - a.visits),
  };
}
