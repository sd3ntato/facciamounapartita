import { dayOf, daysBefore, minuteOf, wallMinute } from './days.ts';
import { type Presence, present } from './presence.ts';
import type { Return } from '../../src/returning.ts';
import type { EventRow, Rows } from './rows.ts';
import { told } from './telling.ts';
import { slotted, type Span, spanAt } from './zoom.ts';

const FEED = 30;
export const GAMES = ['scala40', 'briscola', 'scopa', 'burraco', 'tressette'] as const;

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

export interface Trend {
  readonly span: Span;
  readonly visits: readonly number[];
  readonly started: readonly number[];
}

export interface Summary {
  readonly at: number;
  readonly active: readonly Presence[];
  readonly today: Totals;
  readonly yesterday: Totals;
  readonly fresh: number;
  readonly back: number;
  readonly signed: number;
  readonly searched: number;
  readonly found: number;
  readonly shared: number;
  readonly errors: number;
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

function totals(events: readonly EventRow[]): Totals {
  const games = (kind: EventRow['kind']): number => Math.round(events.reduce((sum, row) => row.kind === kind ? sum + weightOf(row) : sum, 0));
  return { visits: events.filter(({ kind }) => kind === 'entered').length, started: games('started'), over: games('over') };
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

function familiar(events: readonly EventRow[], wanted: readonly Return[]): number {
  return events.filter(({ kind, detail }) => kind === 'familiar' && wanted.some(known => known === detail)).length;
}

export function summarise({ events, plays }: Pick<Rows, 'events' | 'plays'>, now: number): Summary {
  const day = dayOf(now);
  const today = events.filter(row => row.day === day);
  const before = events.filter(row => row.day === daysBefore(day, 1) && minuteOf(row.at) <= minuteOf(now));
  return {
    at: now,
    active: present({ events, plays }, now),
    today: totals(today),
    yesterday: totals(before),
    fresh: familiar(today, ['new']),
    back: familiar(today, ['yesterday', 'week', 'longer']),
    signed: views(today, ({ kind }) => kind === 'signed'),
    searched: views(today, ({ kind, detail }) => kind === 'opened' && detail.startsWith('search')),
    found: views(today, ({ kind }) => kind === 'found'),
    shared: views(today, ({ kind, detail }) => kind === 'click' && (detail === 'share' || detail === 'copy')),
    errors: today.filter(({ kind }) => kind === 'error').length,
    games: GAMES.map(game => ({ game, ...totals(today.filter(({ page }) => gameOf(page) === game)) })),
    sources: sources(today),
    feed: [...today].reverse().flatMap(row => {
      const text = told(row);
      return text === null ? [] : [{ at: row.at, device: row.device, game: gameOf(row.page), text }];
    }).slice(0, FEED),
  };
}

export function trendOf(events: readonly EventRow[], now: number, zoom: number): Trend {
  const span = spanAt(wallMinute(now), zoom);
  const during = (kind: EventRow['kind']): number[] => slotted(span, events.filter(row => row.kind === kind).map(row => ({ minute: wallMinute(row.at), weight: kind === 'started' ? weightOf(row) : 1 })));
  return { span, visits: during('entered'), started: during('started') };
}
