import { dayBefore, dayOf, minuteOf } from './days.ts';
import type { EventRow, PlayRow, Rows } from './rows.ts';
import { told } from './telling.ts';

const ONLINE = 120_000;
const PLAYING = 90_000;
const FEED = 30;
export const SLOT = 30;
const SLOTS = 24 * 60 / SLOT;
export const GAMES = ['scala40', 'briscola', 'scopa', 'burraco'] as const;

export interface Totals {
  readonly visits: number;
  readonly started: number;
  readonly over: number;
}

export interface GameTotals extends Totals {
  readonly game: string;
}

export interface Source {
  readonly name: string;
  readonly visits: number;
}

export interface Told {
  readonly at: number;
  readonly device: string;
  readonly game: string;
  readonly text: string;
}

export interface Summary {
  readonly at: number;
  readonly online: number;
  readonly today: Totals;
  readonly yesterday: Totals;
  readonly searched: number;
  readonly offered: number;
  readonly found: number;
  readonly shared: number;
  readonly errors: number;
  readonly visits: readonly number[];
  readonly started: readonly number[];
  readonly games: readonly GameTotals[];
  readonly sources: readonly Source[];
  readonly playing: readonly PlayRow[];
  readonly feed: readonly Told[];
}

export function gameOf(page: string): string {
  return page.split(/[/#]/u)[1] ?? '';
}

function peopleIn(detail: string): number {
  const people = Number.parseInt(detail, 10);
  if (!(people > 0)) throw new Error(`nobody started the game "${detail}"`);
  return people;
}

function weighed(events: readonly EventRow[]): Map<number, number> {
  const company = new Map<string, number>();
  const weights = new Map<number, number>();
  for (const { id, view, kind, detail } of events) {
    if (kind === 'started') company.set(view, peopleIn(detail));
    if (kind === 'started' || kind === 'over') weights.set(id, 1 / (company.get(view) ?? 1));
  }
  return weights;
}

function totals(events: readonly EventRow[], weights: ReadonlyMap<number, number>): Totals {
  const games = (kind: EventRow['kind']): number => Math.round(events.reduce((sum, row) => row.kind === kind ? sum + (weights.get(row.id) ?? 0) : sum, 0));
  return { visits: events.filter(({ kind }) => kind === 'entered').length, started: games('started'), over: games('over') };
}

function slotted(events: readonly EventRow[], weight: (row: EventRow) => number): number[] {
  const slots = Array.from({ length: SLOTS }, () => 0);
  for (const row of events) {
    const slot = Math.floor(minuteOf(row.at) / SLOT);
    slots[slot] = (slots[slot] ?? 0) + weight(row);
  }
  return slots.map(Math.round);
}

function sourceOf(host: string): string {
  if (host === '') return 'non si sa';
  for (const name of ['Reddit', 'Google', 'GitHub', 'Facebook', 'Instagram', 'Bing']) if (host.includes(name.toLowerCase())) return name;
  return host;
}

function sources(events: readonly EventRow[]): Source[] {
  const visits = new Map<string, number>();
  for (const { kind, detail } of events) if (kind === 'entered') visits.set(sourceOf(detail), (visits.get(sourceOf(detail)) ?? 0) + 1);
  return [...visits].map(([name, count]) => ({ name, visits: count })).sort((a, b) => b.visits - a.visits);
}

function views(events: readonly EventRow[], wanted: (row: EventRow) => boolean): number {
  return new Set(events.filter(wanted).map(({ view }) => view)).size;
}

export function summarise({ events, plays }: Pick<Rows, 'events' | 'plays'>, now: number): Summary {
  const day = dayOf(now);
  const weights = weighed(events);
  const today = events.filter(row => row.day === day);
  const before = events.filter(row => row.day === dayBefore(day) && minuteOf(row.at) <= minuteOf(now));
  const seen = [...events, ...plays].filter(({ at }) => now - at < ONLINE).map(({ view }) => view);
  return {
    at: now,
    online: new Set(seen).size,
    today: totals(today, weights),
    yesterday: totals(before, weights),
    searched: views(today, ({ kind, detail }) => kind === 'opened' && detail.startsWith('search')),
    offered: today.filter(({ kind }) => kind === 'offered').length,
    found: views(today, ({ kind }) => kind === 'found'),
    shared: views(today, ({ kind, detail }) => kind === 'click' && (detail === 'share' || detail === 'copy')),
    errors: today.filter(({ kind }) => kind === 'error').length,
    visits: slotted(today, ({ kind }) => kind === 'entered' ? 1 : 0),
    started: slotted(today, ({ id, kind }) => kind === 'started' ? weights.get(id) ?? 0 : 0),
    games: GAMES.map(game => ({ game, ...totals(today.filter(({ page }) => gameOf(page) === game), weights) })),
    sources: sources(today),
    playing: plays.filter(({ at, ended }) => ended === 0 && now - at < PLAYING).sort((a, b) => b.seconds - a.seconds),
    feed: [...today].reverse().flatMap(row => {
      const text = told(row);
      return text === null ? [] : [{ at: row.at, device: row.device, game: gameOf(row.page), text }];
    }).slice(0, FEED),
  };
}
