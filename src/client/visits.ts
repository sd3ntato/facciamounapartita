import { GOOGLE_DOOR } from '../google.ts';
import { writeMachine } from '../machine.ts';
import { returning } from '../returning.ts';
import { COUNTER, type Device, type Happening, type Kind, LONGEST_DETAIL, OWN_TABLE } from '../visiting.ts';
import { deviceKind, framed, installed, machine } from './device.ts';
import { tableCode } from './link.ts';
import { lastDay, savedSeat, saveDay } from './memory.ts';
import { hearReports, report, reportAlive } from './reporting.ts';
import { shownTheme } from './theme.ts';

const IDLE = 30_000;
const SECOND = 1000;

interface Visit {
  readonly view: string;
  seconds: number;
  depth: number;
}

interface Visited {
  readonly view: string;
  readonly page: string;
  readonly device: Device;
}

let visit: Visit | null = null;
let arrival: Kind | null = null;
let touched = 0;
let away = false;
let place = '';
const failures = new Set<string>();
const TOUCHES = ['pointerdown', 'pointermove', 'keydown'] as const;

const PLAYERS = '/giocatori/';

function nameless(path: string): string {
  const [plain = ''] = path.split('#');
  return plain.startsWith(PLAYERS) ? PLAYERS.slice(0, -1) : plain;
}

function page(): string {
  return `${nameless(location.pathname)}${tableCode() === null ? '' : '#'}`;
}

export function carriedOver(): boolean {
  return arrival === 'moved';
}

export function visited(): Visited | null {
  return visit === null ? null : { view: visit.view, page: page(), device: deviceKind() };
}

export function sendAt(place: string, kind: Kind, detail: string, value: number): void {
  const from = visited();
  if (from === null) return;
  const happening: Happening = { ...from, page: place, kind, detail: detail.replace(/\s+/gu, ' ').trim().slice(0, LONGEST_DETAIL), value };
  if (!navigator.sendBeacon(COUNTER, JSON.stringify(happening))) console.error('the visit was not sent', kind);
}

export function send(kind: Kind, detail: string, value: number): void {
  sendAt(page(), kind, detail, value);
}

export function tell(kind: Kind, detail: string): void {
  if (framed()) report(kind, detail);
  else send(kind, detail, 0);
}

function reach(): void {
  touched = performance.now();
  if (visit !== null) visit.depth = Math.max(visit.depth, Math.min(100, Math.round((scrollY + innerHeight) / document.documentElement.scrollHeight * 100)));
}

function begin(view: string, seconds: number, kind: Kind, detail: string): void {
  visit = { view, seconds, depth: 0 };
  arrival = kind;
  away = false;
  place = page();
  reach();
  tell(kind, detail);
  const last = lastDay();
  const today = new Date().toLocaleDateString('sv-SE');
  saveDay(today);
  if (kind !== 'entered') return;
  tell('familiar', returning(last, today));
  tell('theme', shownTheme());
  tell('machine', writeMachine(machine()));
}

function carried(): Visit | null {
  const state: unknown = history.state;
  if (typeof state !== 'object' || state === null || !('visit' in state)) return null;
  history.replaceState(null, '');
  return state.visit as Visit;
}

export function carryVisit(): void {
  if (visit !== null) history.replaceState({ visit }, '');
}

function opening(): string {
  if (installed()) return 'app';
  const code = tableCode();
  return code !== null && savedSeat(code) !== null ? OWN_TABLE : '';
}

function arrive(): void {
  const view = crypto.randomUUID();
  const [navigation] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  if (navigation === undefined) throw new Error('the browser does not tell how the page was opened');
  if (navigation.type !== 'navigate') {
    begin(view, 0, 'returned', navigation.type);
    return;
  }
  if (document.referrer === '') {
    begin(view, 0, 'entered', opening());
    return;
  }
  const from = new URL(document.referrer);
  if (from.origin === location.origin) begin(view, 0, 'moved', nameless(from.pathname));
  else if (from.origin === new URL(GOOGLE_DOOR).origin) begin(view, 0, 'moved', nameless(location.pathname));
  else begin(view, 0, 'entered', from.hostname);
}

function pause(): void {
  if (visit === null || away) return;
  away = true;
  sendAt(place, 'seconds', '', visit.seconds);
  sendAt(place, 'depth', '', visit.depth);
}

function clicked({ target }: MouseEvent): void {
  if (!(target instanceof Element) || target.closest('#table, #hand, #phrases, #bubbles, #draft, #options, .side') !== null) return;
  const pressed = target.closest<HTMLElement>('a, button');
  if (pressed === null) return;
  const href = pressed.getAttribute('href');
  const label = pressed.dataset.label ?? pressed.getAttribute('id') ?? (href === null ? pressed.textContent : nameless(href));
  tell('click', label);
}

function failed(message: string): void {
  if (failures.has(message)) return;
  failures.add(message);
  tell('error', message);
}

function touch(): void {
  touched = performance.now();
}

function watchFailures(): void {
  addEventListener('error', ({ message }) => { failed(message); });
  addEventListener('unhandledrejection', ({ reason }) => { failed(String(reason)); });
}

function watch(): void {
  setInterval(() => {
    place = page();
    if (visit !== null && !document.hidden && performance.now() - touched < IDLE) visit.seconds += 1;
  }, SECOND);
  addEventListener('scroll', reach, { passive: true });
  for (const kind of TOUCHES) addEventListener(kind, touch, { passive: true });
  hearReports(touch, tell);
  addEventListener('click', clicked, { capture: true });
  addEventListener('pagehide', pause);
  addEventListener('pageshow', ({ persisted }) => { if (persisted) begin(crypto.randomUUID(), 0, 'returned', 'back_forward'); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    else away = false;
  });
  addEventListener('appinstalled', () => { tell('installed', ''); });
  watchFailures();
}

export function wireVisits(): void {
  if (framed()) {
    for (const kind of TOUCHES) addEventListener(kind, reportAlive, { passive: true });
    watchFailures();
    return;
  }
  watch();
  const before = carried();
  if (before !== null) begin(before.view, before.seconds, 'moved', nameless(location.pathname));
  else if (document.hidden) document.addEventListener('visibilitychange', arrive, { once: true });
  else arrive();
}
