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
  const boxes = [...element('piles', HTMLElement).children].map(shown => within(shown.getBoundingClientRect())).filter(({ w }) => w > 0);
  const x = Math.min(...boxes.map(box => box.x));
  const y = Math.min(...boxes.map(box => box.y));
  return swollen({ x, y, w: Math.max(...boxes.map(box => box.x + box.w)) - x, h: Math.max(...boxes.map(box => box.y + box.h)) - y }, SHORE);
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
