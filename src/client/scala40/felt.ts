import { type Box, clamp } from '../../geometry.ts';
import { area } from '../area.ts';
import { element } from '../dom.ts';
import { seatAngle } from '../perspective.ts';
import { outside, swollen } from './packing.ts';

const PILE_GAP = 12;
const SHORE = 10;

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
  return swollen({ x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }, SHORE);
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

export function settle(wanted: Box, taken: readonly Box[]): Box {
  const { clientWidth: width, clientHeight: height } = area();
  const x = clamp(wanted.x, 0, Math.max(width - wanted.w, 0));
  const y = clamp(wanted.y, 0, Math.max(height - wanted.h, 0));
  return outside({ ...wanted, x, y }, taken, width, height);
}
