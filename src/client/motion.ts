const FLIGHT = 400;
const SETTLE = 200;
const FLIGHT_ID = 'flight';

interface Flight {
  readonly selector: string;
  readonly from: DOMRect;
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

function offset(item: HTMLElement, from: DOMRect): string | null {
  const to = item.getBoundingClientRect();
  const lying = to.width > to.height;
  const x = from.left + from.width / 2 - to.left - to.width / 2;
  const y = from.top + from.height / 2 - to.top - to.height / 2;
  const scale = from.width / (lying ? to.height : to.width);
  if (!lying && Math.hypot(x, y) < 1 && Math.abs(scale - 1) < 0.01) return null;
  return `translate(${String(x)}px, ${String(y)}px) rotate(${lying ? '90' : '0'}deg) scale(${String(scale)})`;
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
    const start = offset(item, flight.from);
    const animation = start === null ? null : shift(item, start, FLIGHT, 'ease-out', FLIGHT_ID);
    if (animation !== null) animation.currentTime = now - flight.started;
  }
}

export function launch(selector: string, from: DOMRect): void {
  if (still()) return;
  flights.push({ selector, from, started: performance.now() });
  replay();
}
