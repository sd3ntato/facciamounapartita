import type { Place } from '../game/state.ts';
import { area, island, settle, within } from './area.ts';
import { LIVE_EVERY } from './channel.ts';
import { type Box, free } from './packing.ts';
import { toView } from './perspective.ts';
import { store } from './store.ts';

export interface Item {
  readonly key: string;
  readonly element: HTMLElement;
  readonly at: Place | null;
}

export function meldKey(index: number): string {
  return `m${String(index)}`;
}

export function groupKey(key: number): string {
  return `g${String(key)}`;
}

export function put(item: HTMLElement, box: Box): void {
  item.style.left = `${String(box.x)}px`;
  item.style.top = `${String(box.y)}px`;
}

function glide(item: HTMLElement, from: Box | undefined, to: Box): void {
  if (from === undefined || (from.x === to.x && from.y === to.y)) return;
  item.animate([{ transform: `translate(${String(from.x - to.x)}px, ${String(from.y - to.y)}px)` }, { transform: 'none' }], { duration: LIVE_EVERY, easing: 'linear' });
}

export function arrange(items: readonly Item[]): void {
  const table = area();
  const before = new Map<string, Box>();
  for (const old of table.querySelectorAll<HTMLElement>(':scope > [data-key]')) before.set(old.dataset.key ?? '', within(old.getBoundingClientRect()));
  table.replaceChildren(...items.map(item => item.element));
  const { clientWidth: width, clientHeight: height } = table;
  const rock = island();
  const boxes: Box[] = [rock];
  for (const { key, element: item, at } of [...items.filter(held => held.at !== null), ...items.filter(held => held.at === null)]) {
    item.dataset.key = key;
    const { offsetWidth: w, offsetHeight: h } = item;
    const sliding = store.sliding?.key === key ? store.sliding.at : null;
    const wanted = sliding ?? at;
    const seen = wanted === null ? null : toView(wanted);
    const spot = seen === null ? free(boxes, w, h, width) : { x: seen.x * width - w / 2, y: seen.y * height - h / 2 };
    const box = settle({ ...spot, w, h }, rock);
    boxes.push(box);
    put(item, box);
    if (sliding === null) glide(item, before.get(key), box);
  }
}
