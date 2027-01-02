import { offset } from './offset.ts';

export const FLIGHT = 400;
const SETTLE = 200;
const SHAKE = 400;
const NUDGE = 700;
const SEEN = 1;
const FLIGHT_ID = 'flight';

interface Flight {
  readonly selector: string;
  readonly from: DOMRect | null;
  readonly started: number;
}

export interface Launch {
  readonly selector: string;
  readonly from: DOMRect | null;
  readonly delay: number;
}

let flights: Flight[] = [];

export function still(): boolean {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function shift(item: HTMLElement, from: string, duration: number, easing: string, id: string): Animation | null {
  if (still()) return null;
  return item.animate([{ transform: from }, { transform: 'none' }], { duration, easing, composite: 'add', id });
}

export function shake(item: HTMLElement): void {
  if (still()) return;
  item.animate({ transform: ['none', 'translateX(-5px)', 'translateX(5px)', 'translateX(-3px)', 'translateX(3px)', 'none'], easing: 'ease-in-out' }, { duration: SHAKE, id: 'shake' });
}

export function nudge(item: HTMLElement): void {
  const keyframes = still() ? { filter: ['none', 'brightness(.8)', 'none'] } : { transform: ['none', 'translateY(14px)', 'translateY(14px)', 'none'], easing: 'ease-in-out' };
  item.animate(keyframes, { duration: NUDGE, id: 'nudge' });
}

function appear(item: HTMLElement, elapsed: number): void {
  const animation = item.animate([{ visibility: 'hidden' }, { visibility: 'visible' }], { duration: 1, fill: 'backwards', id: FLIGHT_ID });
  animation.currentTime = elapsed;
}

function fly(item: HTMLElement, start: string, elapsed: number): void {
  const animation = item.animate([{ transform: start, visibility: 'hidden' }, { transform: 'none', visibility: 'visible' }], { duration: FLIGHT, easing: 'ease-out', composite: 'add', fill: 'backwards', id: FLIGHT_ID });
  animation.currentTime = elapsed < 0 ? elapsed : Math.max(elapsed, SEEN);
}

function flying(flight: Flight, now: number): boolean {
  return now - flight.started < FLIGHT;
}

export function airborne(item: HTMLElement): boolean {
  const now = performance.now();
  return flights.some(flight => flying(flight, now) && item.matches(flight.selector));
}

export function settleFrom(item: HTMLElement, from: DOMRect): void {
  const start = offset(item, from);
  if (start !== null && !airborne(item)) shift(item, start, SETTLE, 'ease-out', 'settle');
}

export function replay(): void {
  const now = performance.now();
  flights = flights.filter(flight => flying(flight, now));
  for (const flight of flights) {
    const item = document.querySelector<HTMLElement>(flight.selector);
    if (item === null || item.getAnimations().some(running => running.id === FLIGHT_ID)) continue;
    if (flight.from === null) appear(item, now - flight.started);
    const start = flight.from === null ? null : offset(item, flight.from);
    if (start !== null) fly(item, start, now - flight.started);
  }
}

export function launchAll(launches: readonly Launch[]): void {
  if (still()) return;
  const now = performance.now();
  flights.push(...launches.map(({ selector, from, delay }) => ({ selector, from, started: now + delay })));
  replay();
}

export function launch(selector: string, from: DOMRect | null, delay: number): void {
  launchAll([{ selector, from, delay }]);
}
