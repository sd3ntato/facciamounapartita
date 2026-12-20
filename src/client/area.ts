import type { Place } from '../game/state.ts';
import { element } from './dom.ts';
import { type Box, outside } from './packing.ts';
import { seatAngle, toTable } from './perspective.ts';

const PILE_GAP = 12;

export function area(): HTMLElement {
  return element('melds', HTMLElement);
}

export function within(rect: DOMRect): Box {
  const table = area();
  const origin = table.getBoundingClientRect();
  return { x: rect.left - origin.left - table.clientLeft, y: rect.top - origin.top - table.clientTop, w: rect.width, h: rect.height };
}

export function island(): Box {
  const a = within(element('stock', HTMLElement).getBoundingClientRect());
  const b = within(element('pile', HTMLElement).getBoundingClientRect());
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
}

function perch(button: HTMLElement, dx: number, dy: number): void {
  button.style.left = `calc(50% + ${String(dx * (button.offsetWidth / 2 + PILE_GAP))}px)`;
  button.style.top = `calc(50% + ${String(dy * (button.offsetHeight / 2 + PILE_GAP))}px)`;
}

export function placePiles(): void {
  const angle = seatAngle();
  perch(element('stock', HTMLElement), -Math.cos(angle), Math.sin(angle));
  perch(element('pile', HTMLElement), Math.cos(angle), -Math.sin(angle));
}

export function fraction(x: number, y: number): Place {
  const box = area().getBoundingClientRect();
  return { x: Math.min(Math.max(x / box.width, 0), 1), y: Math.min(Math.max(y / box.height, 0), 1) };
}

export function landing(x: number, y: number): Place {
  const box = area().getBoundingClientRect();
  return toTable(fraction(x - box.left, y - box.top));
}

export function settle(wanted: Box, rock: Box): Box {
  const { clientWidth: width, clientHeight: height } = area();
  const x = Math.min(Math.max(wanted.x, 0), Math.max(width - wanted.w, 0));
  const y = Math.min(Math.max(wanted.y, 0), Math.max(height - wanted.h, 0));
  return outside({ ...wanted, x, y }, rock, width, height);
}
