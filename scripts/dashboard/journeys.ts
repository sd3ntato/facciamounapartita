import type { EventRow } from './rows.ts';
import { daysBefore } from './days.ts';
import { GAMES } from '../../src/game/kin.ts';
import { ALONE, gameOf, sourceOf } from './summary.ts';

const PAUSE = 30 * 60_000;
const COMMONEST = 3;
export const UNTIL = [10, 60, 300, 900, Infinity] as const;
export const LANDINGS = ['giochi', 'regole e dubbi', 'pagina iniziale', 'altre pagine'] as const;
type Landing = (typeof LANDINGS)[number];

export interface Landed {
  readonly visits: number;
  readonly begun: number;
}

export interface Times {
  readonly visits: number;
  readonly begun: number;
  readonly over: number;
  readonly glanced: number;
  readonly lasting: readonly number[];
  readonly landed: Readonly<Record<Landing, Landed>>;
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
  readonly games: readonly Frequent[];
}

interface Journey {
  readonly source: string;
  readonly landing: string;
  readonly day: string;
  readonly events: EventRow[];
}

function pathOf(page: string): string {
  return page.replace(/#$/u, '');
}

function journeysIn(events: readonly EventRow[]): Journey[] {
  const journeys: Journey[] = [];
  const owners = new Map<string, Journey>();
  const latest = new Map<string, { readonly view: string; readonly at: number }>();
  for (const row of events) {
    const { at, day, detail, device, kind, page, view } = row;
    if (!owners.has(view)) {
      const before = latest.get(`${device} ${pathOf(kind === 'moved' ? detail : page)}`);
      const owner = before === undefined || at - before.at > PAUSE ? undefined : owners.get(before.view);
      if (kind === 'entered') {
        const journey = { source: sourceOf(row), landing: pathOf(page), day, events: [] };
        journeys.push(journey);
        owners.set(view, journey);
      } else if ((kind === 'moved' || kind === 'returned') && owner !== undefined) owners.set(view, owner);
    }
    owners.get(view)?.events.push(row);
    latest.set(`${device} ${pathOf(page)}`, { view, at });
  }
  return journeys;
}

function landingOf(path: string): Landing {
  if (path === '/' || path === '') return 'pagina iniziale';
  if (/\/(?:regole|rules|regles|dubbi|strategia)$/u.test(path)) return 'regole e dubbi';
  return GAMES.some(game => game === gameOf(path)) || path.startsWith('/solitario') ? 'giochi' : 'altre pagine';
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

function secondsIn({ events }: Journey): number {
  const views = new Map<string, number>();
  for (const { kind, value, view } of events) if (kind === 'seconds') views.set(view, Math.max(views.get(view) ?? 0, value));
  return [...views.values()].reduce((sum, seconds) => sum + seconds, 0);
}

function timesOf(journeys: readonly Journey[]): Times {
  const count = (wanted: (journey: Journey) => boolean): number => journeys.filter(wanted).length;
  const lengths = journeys.map(secondsIn);
  const landed = (wanted: Landing): Landed => {
    const ours = journeys.filter(({ landing }) => landingOf(landing) === wanted);
    return { visits: ours.length, begun: ours.filter(({ events }) => events.some(begins)).length };
  };
  return {
    visits: journeys.length,
    begun: count(({ events }) => events.some(begins)),
    over: count(({ events }) => events.some(ends)),
    glanced: count(({ events }) => !events.some(begins) && new Set(events.map(({ page }) => pathOf(page))).size === 1),
    lasting: UNTIL.map((until, index) => lengths.filter(seconds => seconds < until && seconds >= (UNTIL[index - 1] ?? 0)).length),
    landed: { 'giochi': landed('giochi'), 'regole e dubbi': landed('regole e dubbi'), 'pagina iniziale': landed('pagina iniziale'), 'altre pagine': landed('altre pagine') },
  };
}

function frequent(pages: readonly string[]): Frequent[] {
  return [...new Set(pages)].map(page => ({ page, visits: pages.filter(other => other === page).length })).sort((a, b) => b.visits - a.visits).slice(0, COMMONEST);
}

export function doingsOf(events: readonly EventRow[], today: string): Doings[] {
  const journeys = journeysIn(events);
  const yesterday = daysBefore(today, 1);
  return [...new Set(journeys.map(({ source }) => source))].map(name => {
    const ours = journeys.filter(({ source }) => source === name);
    const on = (wanted: string): Times => timesOf(ours.filter(({ day }) => day === wanted));
    return {
      name,
      today: on(today),
      yesterday: on(yesterday),
      ever: timesOf(ours),
      games: frequent(ours.flatMap(journey => [...new Set(journey.events.filter(begins).map(gameBegun))])),
    };
  });
}
