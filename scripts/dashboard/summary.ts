import { dayOf, daysBefore, wallMinute } from './days.ts';
import { type Presence, present } from './presence.ts';
import type { Return } from '../../src/returning.ts';
import type { Device } from '../../src/visiting.ts';
import type { EventRow, Rows } from './rows.ts';
import { told } from './telling.ts';
import { slotted, type Span, spanAt } from './zoom.ts';

const FEED = 30;
export const SHARED: readonly string[] = ['share', 'copy', 'recommend', 'to-message', 'to-story', 'to-whatsapp', 'to-telegram', 'to-facebook', 'to-copy', 'to-picture'];
export const GAMES = ['scala40', 'briscola', 'scopa', 'burraco', 'tressette'] as const;
export type Game = (typeof GAMES)[number];

export interface Totals {
  readonly visits: number;
  readonly started: number;
  readonly over: number;
}

export interface Figures extends Totals {
  readonly phones: number;
  readonly computers: number;
  readonly tablets: number;
  readonly seated: number;
  readonly fresh: number | null;
  readonly back: number | null;
  readonly signed: number;
  readonly played: number;
  readonly trained: number;
  readonly shared: number;
  readonly searched: number;
  readonly found: number;
  readonly errors: number;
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

export interface Trend {
  readonly span: Span;
  readonly visits: readonly number[];
  readonly started: readonly number[];
}

export interface Summary {
  readonly at: number;
  readonly active: readonly Presence[];
  readonly today: Figures;
  readonly yesterday: Figures;
  readonly ever: Figures;
  readonly since: string | null;
  readonly games: readonly GameTotals[];
  readonly sources: readonly Source[];
  readonly feed: readonly Told[];
}

export function gameOf(page: string): string {
  return page.split(/[/#]/u)[1] ?? '';
}

function weightOf({ value }: EventRow): number {
  return 1 / Math.max(value, 1);
}

function opens({ kind, page, detail }: EventRow, game: Game): boolean {
  if (gameOf(page) !== game) return false;
  return kind === 'entered' || (kind === 'moved' && gameOf(detail) !== game);
}

function arrivals(events: readonly EventRow[], game: Game | null): EventRow[] {
  return events.filter(row => game === null ? row.kind === 'entered' : opens(row, game));
}

function totals(events: readonly EventRow[], game: Game | null): Totals {
  const games = (kind: EventRow['kind']): number => Math.round(events.reduce((sum, row) => row.kind === kind ? sum + weightOf(row) : sum, 0));
  return { visits: arrivals(events, game).length, started: games('started'), over: games('over') };
}

function sourceOf({ detail, page }: EventRow): string {
  if (detail === '') return page.endsWith('#') ? 'link di un amico' : 'non si sa';
  if (detail === 'app') return 'sito installato';
  for (const name of ['Reddit', 'Google', 'GitHub', 'Facebook', 'Instagram', 'Bing', 'Telegram']) if (detail.includes(name.toLowerCase())) return name;
  return detail;
}

function sources(events: readonly EventRow[]): Source[] {
  const visits = new Map<string, number>();
  for (const row of events) if (row.kind === 'entered') visits.set(sourceOf(row), (visits.get(sourceOf(row)) ?? 0) + 1);
  return [...visits].map(([name, count]) => ({ name, visits: count })).sort((a, b) => b.visits - a.visits);
}

function views(events: readonly EventRow[], wanted: (row: EventRow) => boolean): number {
  return new Set(events.filter(wanted).map(({ view }) => view)).size;
}

function familiar(events: readonly EventRow[], wanted: readonly Return[]): number | null {
  const told = events.filter(({ kind }) => kind === 'familiar');
  return told.length === 0 ? null : told.filter(({ detail }) => wanted.some(known => known === detail)).length;
}

function secondsPlayed(events: readonly EventRow[]): number {
  const visits = new Map<string, number>();
  for (const { kind, page, view, value } of events) if (kind === 'seconds' && page.endsWith('#')) visits.set(view, Math.max(visits.get(view) ?? 0, value));
  return [...visits.values()].reduce((sum, seconds) => sum + seconds, 0);
}

function figures(told: readonly EventRow[], wanted: string | null, game: Game | null): Figures {
  const all = game === null ? told : told.filter(({ page }) => gameOf(page) === game);
  const events = wanted === null ? all : all.filter(({ day }) => day === wanted);
  const earlier = wanted === null ? [] : all.filter(({ day }) => day < wanted);
  const arrived = arrivals(events, game);
  const from = (held: Device): number => arrived.filter(({ device }) => device === held).length;
  return {
    ...totals(events, game),
    phones: from('telefono'),
    computers: from('computer'),
    tablets: from('tablet'),
    seated: views(events, ({ page }) => page.endsWith('#')),
    fresh: game === null ? familiar(events, ['new']) : null,
    back: game === null ? familiar(events, ['yesterday', 'week', 'longer']) : null,
    signed: views(events, ({ kind }) => kind === 'signed'),
    played: secondsPlayed([...earlier, ...events]) - secondsPlayed(earlier),
    trained: views(events, ({ kind, page, detail }) => kind === 'moved' && detail === '/tornei' && GAMES.some(one => one === gameOf(page))),
    shared: views(events, ({ kind, detail }) => kind === 'click' && SHARED.includes(detail)),
    searched: views(events, ({ kind, detail }) => kind === 'opened' && detail.startsWith('search')),
    found: views(events, ({ kind }) => kind === 'found'),
    errors: events.filter(({ kind }) => kind === 'error').length,
  };
}

export function summarise({ events, plays }: Pick<Rows, 'events' | 'plays'>, now: number, game: Game | null): Summary {
  const day = dayOf(now);
  const today = events.filter(row => row.day === day);
  return {
    at: now,
    active: present({ events, plays }, now),
    today: figures(events, day, game),
    yesterday: figures(events, daysBefore(day, 1), game),
    ever: figures(events, null, game),
    since: events[0]?.day ?? null,
    games: GAMES.map(played => ({ game: played, ...totals(today.filter(({ page }) => gameOf(page) === played), played) })),
    sources: sources(today),
    feed: [...today].reverse().flatMap(row => {
      const text = told(row);
      return text === null ? [] : [{ at: row.at, device: row.device, game: gameOf(row.page), text }];
    }).slice(0, FEED),
  };
}

export function trendOf(events: readonly EventRow[], now: number, zoom: number): Trend {
  const minutes = [wallMinute(now), ...events.map(({ at }) => wallMinute(at))];
  const ends = minutes.reduce(({ first, last }, minute) => ({ first: Math.min(first, minute), last: Math.max(last, minute) }), { first: Infinity, last: -Infinity });
  const span = spanAt(ends.first, ends.last, zoom);
  const during = (kind: EventRow['kind']): number[] => slotted(span, events.filter(row => row.kind === kind).map(row => ({ minute: wallMinute(row.at), weight: kind === 'started' ? weightOf(row) : 1 })));
  return { span, visits: during('entered'), started: during('started') };
}
