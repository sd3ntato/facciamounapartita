import type { Place } from '../geometry.ts';
import { element } from './dom.ts';
import { toTable, unit } from './perspective.ts';

export function area(): HTMLElement {
  return element('area', HTMLElement);
}

export function fraction(x: number, y: number): Place {
  const box = area().getBoundingClientRect();
  return { x: unit(x / box.width), y: unit(y / box.height) };
}

export function landing(x: number, y: number): Place {
  const box = area().getBoundingClientRect();
  return toTable(fraction(x - box.left, y - box.top));
}
