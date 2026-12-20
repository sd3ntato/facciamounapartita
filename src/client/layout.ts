import type { Place } from '../game/state.ts';
import { element } from './dom.ts';
import { type Box, free } from './packing.ts';
import { store } from './store.ts';

const FRAME = 9;

export interface Item {
  readonly key: string;
  readonly element: HTMLElement;
  readonly at: Place | null;
}

function area(): HTMLElement {
  return element('melds', HTMLElement);
}

export function fraction(x: number, y: number): Place {
  const box = area().getBoundingClientRect();
  return { x: Math.min(Math.max(x / box.width, 0), 1), y: Math.min(Math.max(y / box.height, 0), 1) };
}

export function landing(x: number, y: number): Place {
  const box = area().getBoundingClientRect();
  return fraction(x - box.left - FRAME, y - box.top - FRAME);
}

export function put(item: HTMLElement, x: number, y: number): void {
  item.style.left = `${String(x)}px`;
  item.style.top = `${String(y)}px`;
}

export function arrange(items: readonly Item[]): void {
  const table = area();
  const { clientWidth: width, clientHeight: height } = table;
  table.replaceChildren(...items.map(item => item.element));
  const boxes: Box[] = [];
  for (const { key, element: item, at } of [...items.filter(held => held.at !== null), ...items.filter(held => held.at === null)]) {
    item.dataset.key = key;
    const { offsetWidth: w, offsetHeight: h } = item;
    const wanted = store.sliding?.key === key ? store.sliding.at : at;
    const spot = wanted === null ? free(boxes, w, h, width) : { x: wanted.x * width, y: wanted.y * height };
    const box = { x: Math.min(Math.max(spot.x, 0), Math.max(width - w, 0)), y: Math.min(Math.max(spot.y, 0), Math.max(height - h, 0)), w, h };
    boxes.push(box);
    put(item, box.x, box.y);
  }
}
