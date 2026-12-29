import type { Command } from '../protocol.ts';
import { type Count, COUNTS, MOST_ATTEMPTS, type Play, PLAYS, type Zone, ZONES } from '../studying.ts';
import type { AnyTable, AnyView } from '../views.ts';
import { attempted, drafted } from './attempts.ts';
import { changeable, tellDeck } from './decking.ts';
import { chosenDeck } from './decks.ts';
import { page } from './page.ts';
import { onChange, store } from './store.ts';
import { meant, type Tap } from './tapping.ts';
import { carriedOver, visited } from './visits.ts';
import { zoneOf } from './zones.ts';

const SECOND = 1000;
const EVERY = 90;
const ASLEEP = 120;
const LONGEST_IDLE = 3600;
const TAP = 6;
const REACTION = 700;
const ASIDE: readonly Command['type'][] = ['bot', 'leave', 'dismiss', 'size', 'quick', 'partner', 'start', 'next', 'join', 'resume', 'cover', 'rewind', 'talk'];

interface Study {
  readonly id: string;
  readonly counts: Record<Count, number>;
  readonly taps: Record<Zone, number>;
  readonly empty: Record<Zone, number>;
  readonly hover: Record<Zone, number>;
  last: string;
  refusal: string;
  readonly refusals: Record<string, number>;
  readonly attempts: string[];
  attempt: string | null;
  tap: Tap | null;
  score: string;
  touched: number;
}

interface Press {
  readonly pointer: number;
  readonly x: number;
  readonly y: number;
  readonly zone: Zone;
}

let study: Study | null = null;
let over: Zone | null = null;
let press: Press | null = null;
let sent = '';
let running: boolean | null = null;
let away = false;

function zeros<Name extends string>(names: readonly Name[]): Record<Name, number> {
  return Object.fromEntries(names.map(name => [name, 0])) as Record<Name, number>;
}

function navigation(): PerformanceNavigationTiming {
  const [found] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  if (found === undefined) throw new Error('the browser does not tell how the page was opened');
  return found;
}

function begun(): Study {
  const { domContentLoadedEventEnd } = navigation();
  const counts = zeros(COUNTS);
  counts.loaded = Math.round(domContentLoadedEventEnd);
  counts.resumed = running === true && !carriedOver() ? 1 : 0;
  running = false;
  return { id: crypto.randomUUID(), counts, taps: zeros(ZONES), empty: zeros(ZONES), hover: zeros(ZONES), last: '', refusal: '', refusals: {}, attempts: [], attempt: null, tap: null, score: '', touched: performance.now() };
}

function report(): void {
  const visit = visited();
  if (study === null || visit === null) return;
  const { id, counts, taps, empty, hover, last, refusal, refusals, attempts, score, touched } = study;
  if (counts.ended === 0) counts.idle = Math.min(LONGEST_IDLE, Math.round((performance.now() - touched) / SECOND));
  const play: Play = { id, ...visit, counts, taps, empty, hover, last, refusal, refusals, attempts, score };
  const text = JSON.stringify(play);
  if (text === sent) return;
  sent = text;
  if (!navigator.sendBeacon(PLAYS, text)) console.error('the game was not counted');
}

function measure({ counts }: Study, view: AnyView, table: AnyTable, you: number): string {
  const { places, turn } = page().look(table);
  counts.bots = view.seats.filter(seat => seat.bot).length;
  counts.people = view.seats.length - counts.bots;
  counts.width = innerWidth;
  counts.height = innerHeight;
  counts.mine = turn === you ? 1 : 0;
  counts.cards = table.hand?.length ?? 0;
  counts.stock = table.stock;
  return [...places.slice(you), ...places.slice(0, you)].map(({ detail }) => detail).join(' / ');
}

function follow(): void {
  const { view } = store;
  if (view === null) return;
  running ??= view.table !== null;
  if (view.table === null || view.you === null) return;
  const ended = page().look(view.table).over;
  if (study === null || study.counts.ended === 1) {
    if (ended) return;
    study = begun();
    if (study.counts.resumed === 0 && changeable()) tellDeck('played', chosenDeck());
  }
  study.score = measure(study, view, view.table, view.you);
  if (!ended) return;
  study.counts.ended = 1;
  report();
}

function tick(): void {
  if (study === null || study.counts.ended === 1 || document.hidden || store.view === null || store.view.table === null) return;
  const { counts, hover, touched } = study;
  const { turn } = page().look(store.view.table);
  counts.seconds += 1;
  if (turn === store.view.you) counts.own += 1;
  else if (turn !== null) counts.waiting += 1;
  if (over !== null) hover[over] += 1;
  if (counts.seconds % EVERY === 0 && performance.now() - touched < ASLEEP * SECOND) report();
}

function leave(): void {
  if (away) return;
  away = true;
  report();
}

function comeBack(): void {
  away = false;
  if (study !== null) study.touched = performance.now();
}

export function acted(command: Command): void {
  if (study === null || ASIDE.includes(command.type) || ('live' in command && command.live)) return;
  const { counts } = study;
  counts.moves += 1;
  if (counts.moves === 1) counts.first = counts.seconds;
  if (study.refusal !== '') counts.since += 1;
  study.last = command.type;
  const table = store.view?.table ?? null;
  study.attempt = table === null ? null : attempted(command, table);
}

export function refused(reason: string): void {
  if (study === null) return;
  study.counts.refused += 1;
  study.counts.since = 0;
  study.refusal = reason;
  const kind = reason.replace(/\d+/gu, 'N');
  study.refusals[kind] = (study.refusals[kind] ?? 0) + 1;
  study.last = 'refused';
  const table = store.view?.table ?? null;
  const attempt = study.attempt ?? (table === null ? null : drafted(table));
  study.attempt = null;
  if (attempt !== null && study.attempts.length < MOST_ATTEMPTS) study.attempts.push(attempt);
}

export function disconnected(): void {
  if (study !== null) study.counts.lost += 1;
}

export function returned(): void {
  if (study === null) return;
  study.counts.returned += 1;
  study.last = 'returned';
}

function choosing(): boolean {
  return document.querySelector('#choice:not([hidden]), #spread:not([hidden])') !== null;
}

function noteTap(noted: Study, target: Element, zone: Zone): void {
  const table = store.view?.table ?? null;
  if (table === null) return;
  const card = target.closest<HTMLElement>('#hand [data-card]')?.dataset.card ?? null;
  const tap = { at: performance.now(), zone, card };
  const playing = table.phase === 'play' && page().look(table).turn === store.view?.you;
  for (const count of meant(noted.tap, tap, playing, noted.counts.dragged > 0)) noted.counts[count] += 1;
  noted.tap = tap;
}

function tapped(target: Element): void {
  if (study === null) return;
  const { counts, taps, empty } = study;
  const zone = zoneOf(target);
  taps[zone] += 1;
  noteTap(study, target, zone);
  if (target.closest('#help[aria-expanded="false"]') !== null) counts.helped += 1;
  if (target.closest('a[href$="/regole"]') !== null) counts.ruled += 1;
  if (zone === 'buttons' || zone === 'around' || choosing()) return;
  const before = counts.moves + counts.refused;
  const tried = study;
  setTimeout(() => {
    if (counts.moves + counts.refused !== before || choosing()) return;
    empty[zone] += 1;
    tried.last = `empty ${zone}`;
  }, REACTION);
}

function pressed({ pointerId, clientX, clientY, target }: PointerEvent): void {
  press = target instanceof Element ? { pointer: pointerId, x: clientX, y: clientY, zone: zoneOf(target) } : null;
  if (study !== null) study.touched = performance.now();
}

function released({ pointerId, clientX, clientY, target }: PointerEvent): void {
  const start = press;
  press = null;
  if (start?.pointer !== pointerId || !(target instanceof Element)) return;
  if (Math.hypot(clientX - start.x, clientY - start.y) < TAP) tapped(target);
  else if (start.zone === 'hand' && study !== null) {
    study.counts.dragged += 1;
    study.tap = null;
  }
}

export function wireStudy(): void {
  onChange(follow);
  setInterval(tick, SECOND);
  addEventListener('pointerdown', pressed, { capture: true });
  addEventListener('pointerup', released, { capture: true });
  addEventListener('pointermove', ({ pointerType, target }) => { over = pointerType === 'mouse' && target instanceof Element ? zoneOf(target) : null; }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { over = null; });
  addEventListener('pagehide', leave);
  addEventListener('pageshow', comeBack);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) leave();
    else comeBack();
  });
}
