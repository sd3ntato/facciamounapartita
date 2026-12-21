import { offset } from './offset.ts';

export const FLIGHT = 400;
const SETTLE = 200;
const FLIGHT_ID = 'flight';

interface Flight {
  readonly selector: string;
  readonly from: DOMRect | null;
  readonly started: number;
}

let flights: Flight[] = [];

function still(): boolean {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function shift(item: HTMLElement, from: string, duration: number, easing: string, id: string): Animation | null {
  if (still()) return null;
  return item.animate([{ transform: from }, { transform: 'none' }], { duration, easing, composite: 'add', id });
}

function appear(item: HTMLElement, elapsed: number): void {
  const animation = item.animate([{ visibility: 'hidden' }, { visibility: 'visible' }], { duration: 1, fill: 'backwards', id: FLIGHT_ID });
  animation.currentTime = elapsed;
}

function fly(item: HTMLElement, start: string, elapsed: number): void {
  const animation = item.animate([{ transform: start, visibility: 'hidden' }, { transform: 'none', visibility: 'visible' }], { duration: FLIGHT, easing: 'ease-out', composite: 'add', fill: 'backwards', id: FLIGHT_ID });
  animation.currentTime = elapsed;
}

export function airborne(item: HTMLElement): boolean {
  return flights.some(flight => item.matches(flight.selector));
}

export function settleFrom(item: HTMLElement, from: DOMRect): void {
  const start = offset(item, from);
  if (start !== null && !airborne(item)) shift(item, start, SETTLE, 'ease-out', 'settle');
}

export function replay(): void {
  const now = performance.now();
  flights = flights.filter(flight => now - flight.started < FLIGHT);
  for (const flight of flights) {
    const item = document.querySelector<HTMLElement>(flight.selector);
    if (item === null || item.getAnimations().some(running => running.id === FLIGHT_ID)) continue;
    if (flight.from === null) appear(item, now - flight.started);
    const start = flight.from === null ? null : offset(item, flight.from);
    if (start !== null) fly(item, start, now - flight.started);
  }
}

export function launch(selector: string, from: DOMRect | null, delay: number): void {
  if (still()) return;
  flights.push({ selector, from, started: performance.now() + delay });
  replay();
}
