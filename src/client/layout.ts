import type { Place } from '../game/state.ts';
import { entry } from '../game/errors.ts';
import type { Box } from '../geometry.ts';
import type { TableView } from '../views.ts';
import { area, island, settle, within } from './area.ts';
import { LIVE_EVERY } from './channel.ts';
import { shift } from './motion.ts';
import { toView } from './perspective.ts';
import { remember } from './remember.ts';
import { store } from './store.ts';

export interface Item {
  readonly key: string;
  readonly element: HTMLElement;
  readonly at: Place;
}

export function meldKey(index: number): string {
  return `m${String(index)}`;
}

export function groupKey(key: number): string {
  return `g${String(key)}`;
}

export function placeOf(table: TableView, meld: number): Place {
  return entry(table.places, meld, 'meld place');
}

export function put(item: HTMLElement, box: Box): void {
  item.style.left = `${String(box.x)}px`;
  item.style.top = `${String(box.y)}px`;
}

function glide(item: HTMLElement, seen: DOMRect | undefined, to: Box): void {
  const from = seen === undefined ? null : within(seen);
  if (from === null || (from.x === to.x && from.y === to.y)) return;
  shift(item, `translate(${String(from.x - to.x)}px, ${String(from.y - to.y)}px)`, LIVE_EVERY, 'linear', 'glide');
}

export function arrange(items: readonly Item[]): void {
  const table = area();
  const before = remember(table, ':scope > [data-key]', 'key');
  table.replaceChildren(...items.map(item => item.element));
  const { clientWidth: width, clientHeight: height } = table;
  const rock = island();
  for (const { key, element: item, at } of items) {
    item.dataset.key = key;
    const { offsetWidth: w, offsetHeight: h } = item;
    const sliding = store.sliding?.key === key ? store.sliding.at : null;
    const seen = toView(sliding ?? at);
    const box = settle({ x: seen.x * width - w / 2, y: seen.y * height - h / 2, w, h }, rock);
    put(item, box);
    if (sliding === null) glide(item, before.get(key), box);
  }
}
