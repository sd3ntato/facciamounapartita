import { DECKS } from '../../src/client/decks.ts';
import { type Days, dayOf, daysAsked, daysBefore, wallMinute } from './days.ts';
import { type Presence, present } from './presence.ts';
import { GAMES } from '../../src/game/kin.ts';
import { type Browser, readMachine, type System } from '../../src/machine.ts';
import type { GameName } from '../../src/game/rules.ts';
import type { Return } from '../../src/returning.ts';
import { DECK_ACTS, type DeckAct, OWN_TABLE } from '../../src/visiting.ts';
import type { Device, Elsewhere, Theme } from '../../src/visiting.ts';
import type { EventRow, Rows } from './rows.ts';
import { told } from './telling.ts';
import { comebacks, stayed } from './visits.ts';
import { slotted, type Span, spanAt } from './zoom.ts';

const FEED = 30;
const COMMONEST = 12;
const WINDOW_STEP = 100;
const BROWSER_NAMES: Readonly<Record<Browser, string>> = { saved: 'app salvata', facebook: 'dentro Facebook', instagram: 'dentro Instagram', google: 'dentro l’app di Google', samsung: 'Samsung', edge: 'Edge', opera: 'Opera', duckduckgo: 'DuckDuckGo', firefox: 'Firefox', app: 'dentro un’altra app', chrome: 'Chrome', safari: 'Safari', other: 'altro browser' };
const SYSTEM_NAMES: Readonly<Record<System, string>> = { ipad: 'iPad', iphone: 'iPhone', android: 'Android', windows: 'Windows', mac: 'Mac', chromeos: 'ChromeOS', linux: 'Linux', other: 'altro sistema' };
const INTRUDERS = ['Java object is gone', '__gCrWeb'];
export const SHARED: readonly string[] = ['share', 'copy', 'recommend', 'to-message', 'to-story', 'to-whatsapp', 'to-telegram', 'to-facebook', 'to-copy', 'to-picture'];
const AGAIN = 'next';
const LEAVING: readonly string[] = ['elsewhere-home', ...GAMES.map(game => `elsewhere-${game}`)];
export const FOLLOWED: readonly string[] = [AGAIN, ...LEAVING];
export const ALONE = ['solitaire', 'pyramid', 'spider'].map(name => ({ name, begun: `${name}-begun`, won: `${name}-won` }));
const ARMS: readonly Elsewhere[] = ['shown', 'hidden'];
const SINGLE_HAND: GameName = 'briscola';

export interface Totals {
  readonly visits: number;
  readonly started: number;
  readonly hands: number;
  readonly over: number;
}

export interface Figures extends Totals {
  readonly phones: number;
  readonly computers: number;
  readonly tablets: number;
  readonly fresh: number | null;
  readonly back: number | null;
  readonly dark: number | null;
  readonly signed: number;
  readonly played: number;
  readonly trained: number;
  readonly shared: number;
  readonly searched: number;
  readonly found: number;
  readonly errors: number;
}

interface Stretch {
  readonly earlier: readonly EventRow[];
  readonly events: readonly EventRow[];
  readonly back: ReadonlySet<number>;
}

export interface GameTotals extends Totals {
  readonly game: string;
}

export interface AloneTotals {
  readonly name: string;
  readonly begun: number;
  readonly won: number;
}

export interface Counted {
  readonly name: string;
  readonly today: number;
  readonly yesterday: number;
  readonly ever: number;
}

export interface Told {
  readonly at: number;
  readonly device: string;
  readonly game: string;
  readonly text: string;
}

export interface Wandering {
  readonly arm: Elsewhere;
  readonly endings: number;
  readonly left: number;
  readonly again: number;
}

export interface DeckUse extends Readonly<Record<DeckAct, number>> {
  readonly name: string;
}

export interface Course {
  readonly span: Span;
  readonly values: readonly number[];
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
  readonly sources: readonly Counted[];
  readonly browsers: readonly Counted[];
  readonly screens: readonly Counted[];
  readonly windows: readonly Counted[];
  readonly feed: readonly Told[];
  readonly wanderings: readonly Wandering[];
  readonly decks: readonly DeckUse[];
}

export function gameOf(page: string): string {
  return page.split(/[/#]/u)[1] ?? '';
}

function weightOf({ value }: EventRow): number {
  return 1 / Math.max(value, 1);
}

function within(page: string, games: readonly GameName[]): boolean {
  return games.some(game => game === gameOf(page));
}

export function among(events: readonly EventRow[], games: readonly GameName[]): readonly EventRow[] {
  return games.length === 0 ? events : events.filter(({ page }) => within(page, games));
}

function opens({ kind, page, detail }: EventRow, games: readonly GameName[]): boolean {
  if (!within(page, games)) return false;
  return kind === 'entered' || (kind === 'moved' && !within(detail, games));
}

function arrivals({ earlier, events, back }: Stretch, games: readonly GameName[]): EventRow[] {
  return [...events.filter(row => back.has(row.id) || (games.length === 0 ? row.kind === 'entered' : opens(row, games))), ...stayed(earlier, events)];
}

function stretch(told: readonly EventRow[], wanted: Days | null, back: ReadonlySet<number>, games: readonly GameName[]): Stretch {
  const all = among(told, games);
  if (wanted === null) return { earlier: [], events: all, back };
  return { earlier: all.filter(({ day }) => day < wanted.from), events: all.filter(({ day }) => day >= wanted.from && day <= wanted.to), back };
}

function endsHand({ kind, page }: EventRow): boolean {
  return kind === (gameOf(page) === SINGLE_HAND ? 'over' : 'hand');
}

function totals(during: Stretch, games: readonly GameName[]): Totals {
  const { events } = during;
  const count = (wanted: (row: EventRow) => boolean): number => Math.round(events.reduce((sum, row) => wanted(row) ? sum + weightOf(row) : sum, 0));
  return { visits: arrivals(during, games).length, started: count(({ kind }) => kind === 'started'), hands: count(endsHand), over: count(({ kind }) => kind === 'over') };
}

export function sourceOf({ detail, page }: EventRow): string {
  if (detail === '') return page.endsWith('#') ? 'link di un amico' : 'non si sa';
  if (detail === 'app') return 'sito installato';
  if (detail === OWN_TABLE) return 'torna al suo tavolo';
  for (const name of ['Reddit', 'Google', 'GitHub', 'Facebook', 'Instagram', 'Bing', 'Telegram']) if (detail.includes(name.toLowerCase())) return name;
  return detail;
}

function sized(width: number, height: number): string {
  return `${String(width)}×${String(height)}`;
}

function browserIn({ detail }: EventRow): string | null {
  const machine = readMachine(detail);
  return machine === null ? null : `${BROWSER_NAMES[machine.browser]}, ${SYSTEM_NAMES[machine.system]}`;
}

function screenIn({ detail, device }: EventRow): string | null {
  const machine = readMachine(detail);
  if (machine === null) return null;
  const { width, height } = machine.screen;
  return device === 'computer' ? `${device} ${sized(width, height)}` : `${device} ${sized(Math.min(width, height), Math.max(width, height))}`;
}

function rounded(length: number): number {
  return Math.round(length / WINDOW_STEP) * WINDOW_STEP;
}

function windowIn({ detail, device }: EventRow): string | null {
  const machine = readMachine(detail);
  if (machine === null) return null;
  const { width, height } = machine.page;
  if (device === 'computer') return `${device} ~${sized(rounded(width), rounded(height))}`;
  return `${device} ${sized(width, height)}, ${width > height ? 'orizzontale' : 'verticale'}`;
}

function counted(events: readonly EventRow[], today: string, asked: EventRow['kind'], naming: (row: EventRow) => string | null): Counted[] {
  const yesterday = daysBefore(today, 1);
  const named = events.filter(({ kind }) => kind === asked).flatMap(row => {
    const name = naming(row);
    return name === null ? [] : [{ name, day: row.day }];
  });
  return [...new Set(named.map(({ name }) => name))].map(name => {
    const from = named.filter(row => row.name === name);
    const on = (wanted: string): number => from.filter(({ day }) => day === wanted).length;
    return { name, today: on(today), yesterday: on(yesterday), ever: from.length };
  }).sort((a, b) => b.ever - a.ever);
}

function views(events: readonly EventRow[], wanted: (row: EventRow) => boolean): number {
  return new Set(events.filter(wanted).map(({ view }) => view)).size;
}

function answering(events: readonly EventRow[], asked: 'familiar' | 'theme', wanted: readonly (Return | Theme)[]): number | null {
  const told = events.filter(({ kind }) => kind === asked);
  return told.length === 0 ? null : told.filter(({ detail }) => wanted.some(known => known === detail)).length;
}

function secondsPlayed(events: readonly EventRow[]): number {
  const visits = new Map<string, number>();
  for (const { kind, page, view, value } of events) if (kind === 'seconds' && page.endsWith('#')) visits.set(view, Math.max(visits.get(view) ?? 0, value));
  return [...visits.values()].reduce((sum, seconds) => sum + seconds, 0);
}

function figures(during: Stretch, games: readonly GameName[]): Figures {
  const { earlier, events } = during;
  const arrived = arrivals(during, games);
  const from = (held: Device): number => arrived.filter(({ device }) => device === held).length;
  return {
    ...totals(during, games),
    phones: from('telefono'),
    computers: from('computer'),
    tablets: from('tablet'),
    fresh: games.length === 0 ? answering(events, 'familiar', ['new']) : null,
    back: games.length === 0 ? answering(events, 'familiar', ['yesterday', 'week', 'longer']) : null,
    dark: games.length === 0 ? answering(events, 'theme', ['dark']) : null,
    signed: views(events, ({ kind }) => kind === 'signed'),
    played: secondsPlayed([...earlier, ...events]) - secondsPlayed(earlier),
    trained: views(events, ({ kind, page, detail }) => kind === 'moved' && detail === '/tornei' && GAMES.some(one => one === gameOf(page))),
    shared: views(events, ({ kind, detail }) => kind === 'click' && SHARED.includes(detail)),
    searched: views(events, ({ kind, detail }) => kind === 'opened' && detail.startsWith('search')),
    found: views(events, ({ kind }) => kind === 'found'),
    errors: events.filter(({ kind, detail }) => kind === 'error' && !INTRUDERS.some(intruder => detail.includes(intruder))).length,
  };
}

function wanderings(events: readonly EventRow[]): Wandering[] {
  const pressed = events.filter(({ kind, detail }) => kind === 'click' && FOLLOWED.includes(detail));
  const endings = events.filter(({ kind }) => kind === 'elsewhere');
  const begun = events.filter(({ kind }) => kind === 'started');
  return ARMS.flatMap(arm => {
    const ours = endings.filter(({ detail }) => detail === arm);
    const followed = (wanted: readonly string[]): number => ours.filter(({ view, at }) => {
      const until = begun.find(start => start.view === view && start.at > at)?.at ?? Infinity;
      return pressed.some(click => click.view === view && click.at >= at && click.at <= until && wanted.includes(click.detail));
    }).length;
    return ours.length === 0 ? [] : [{ arm, endings: ours.length, left: followed(LEAVING), again: followed([AGAIN]) }];
  });
}

function decksIn(events: readonly EventRow[]): DeckUse[] {
  const dealt = events.filter(({ kind }) => kind === 'deck');
  return DECKS.map(({ folder, region, name }) => {
    const times = (act: DeckAct): number => dealt.filter(({ detail }) => detail === `${act} ${folder}`).length;
    return { name: `${region} ${name}`, played: times('played'), chosen: times('chosen'), wanted: times('wanted'), won: times('won') };
  }).filter(use => DECK_ACTS.some(act => use[act] > 0)).sort((a, b) => b.played - a.played);
}

export function gamesDuring(events: readonly EventRow[], days: Days | null): GameTotals[] {
  const back = comebacks(events);
  return GAMES.map(game => ({ game, ...totals(stretch(events, days, back, [game]), [game]) }));
}

export function aloneDuring(events: readonly EventRow[], days: Days | null): AloneTotals[] {
  const pressed = stretch(events, days, new Set(), []).events.filter(({ kind }) => kind === 'click');
  const times = (wanted: string): number => pressed.filter(({ detail }) => detail === wanted).length;
  return ALONE.map(({ name, begun, won }) => ({ name, begun: times(begun), won: times(won) }));
}

export function summarise({ events, plays }: Pick<Rows, 'events' | 'plays'>, now: number, games: readonly GameName[]): Summary {
  const day = dayOf(now);
  const today = events.filter(row => row.day === day);
  const ours = among(events, games);
  const back = comebacks(events);
  return {
    at: now,
    active: present({ events, plays }, now),
    today: figures(stretch(events, daysAsked('oggi', day), back, games), games),
    yesterday: figures(stretch(events, daysAsked('ieri', day), back, games), games),
    ever: figures(stretch(events, null, back, games), games),
    since: events[0]?.day ?? null,
    sources: counted(ours, day, 'entered', sourceOf),
    browsers: counted(ours, day, 'machine', browserIn).slice(0, COMMONEST),
    screens: counted(ours, day, 'machine', screenIn).slice(0, COMMONEST),
    windows: counted(ours, day, 'machine', windowIn).slice(0, COMMONEST),
    feed: [...today].reverse().flatMap(row => {
      const text = told(row);
      return text === null ? [] : [{ at: row.at, device: row.device, game: gameOf(row.page), text }];
    }).slice(0, FEED),
    wanderings: wanderings(events),
    decks: decksIn(events),
  };
}

function spanOver(events: readonly EventRow[], now: number, zoom: number): Span {
  const minutes = [wallMinute(now), ...events.map(({ at }) => wallMinute(at))];
  const ends = minutes.reduce(({ first, last }, minute) => ({ first: Math.min(first, minute), last: Math.max(last, minute) }), { first: Infinity, last: -Infinity });
  return spanAt(ends.first, ends.last, zoom);
}

function along(span: Span, rows: readonly EventRow[], weight: (row: EventRow) => number): number[] {
  return slotted(span, rows.map(row => ({ minute: wallMinute(row.at), weight: weight(row) })));
}

export function arrivalsAmong(events: readonly EventRow[], games: readonly GameName[]): EventRow[] {
  return arrivals(stretch(events, null, comebacks(events), games), games);
}

export function trendOf(events: readonly EventRow[], now: number, zoom: number, games: readonly GameName[]): Trend {
  const span = spanOver(events, now, zoom);
  return { span, visits: along(span, arrivalsAmong(events, games), () => 1), started: along(span, among(events, games).filter(({ kind }) => kind === 'started'), weightOf) };
}

export function googleOf(events: readonly EventRow[], now: number, zoom: number, games: readonly GameName[]): Course {
  const span = spanOver(events, now, zoom);
  return { span, values: along(span, among(events, games).filter(row => row.kind === 'entered' && sourceOf(row) === 'Google'), () => 1) };
}
