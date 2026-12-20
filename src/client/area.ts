import type { Place } from '../game/state.ts';
import { element } from './dom.ts';
import { type Box, outside } from './packing.ts';
import { toTable } from './perspective.ts';

export function area(): HTMLElement {
  return element('melds', HTMLElement);
}

export function within(rect: DOMRect): Box {
  const table = area();
  const origin = table.getBoundingClientRect();
  return { x: rect.left - origin.left - table.clientLeft, y: rect.top - origin.top - table.clientTop, w: rect.width, h: rect.height };
}

export function island(): Box {
  return within(element('piles', HTMLElement).getBoundingClientRect());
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
