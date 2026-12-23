import type { Place } from '../../geometry.ts';
import { entry } from '../../game/errors.ts';
import type { Box } from '../../geometry.ts';
import type { Laid } from '../../game/laid.ts';
import { area } from '../area.ts';
import { island, settle, within } from './felt.ts';
import { LIVE_EVERY } from '../channel.ts';
import { shift } from '../motion.ts';
import { toView } from '../perspective.ts';
import { remember } from '../remember.ts';
import { renew } from '../renewing.ts';
import { apart, swollen } from './packing.ts';
import { laying } from './laying.ts';

export interface Item {
  readonly key: string;
  readonly element: HTMLElement;
  readonly at: Place;
}

const PADDING = 5;
const GLIDE = 'glide';
const SCALES = [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.42] as const;

interface Packed {
  readonly boxes: ReadonlyMap<string, Box>;
  readonly clear: boolean;
}

export function meldKey(index: number): string {
  return `m${String(index)}`;
}

export function groupKey(key: number): string {
  return `g${String(key)}`;
}

export function placeOf(table: Laid, meld: number): Place {
  return entry(table.places, meld, 'meld place');
}

export function put(item: HTMLElement, box: Box): void {
  item.style.left = `${String(box.x)}px`;
  item.style.top = `${String(box.y)}px`;
}

function glide(item: HTMLElement, seen: DOMRect | undefined, to: Box): void {
  const from = seen === undefined ? null : within(seen);
  for (const running of item.getAnimations()) if (running.id === GLIDE) running.cancel();
  if (from === null || (from.x === to.x && from.y === to.y)) return;
  shift(item, `translate(${String(from.x - to.x)}px, ${String(from.y - to.y)}px)`, LIVE_EVERY, 'linear', GLIDE);
}

function slidingAt(key: string): Place | null {
  return laying.sliding?.key === key ? laying.sliding.at : null;
}

function packed(items: readonly Item[], table: HTMLElement, longestFirst: boolean): Packed {
  const { clientWidth: width, clientHeight: height } = table;
  const rock = island();
  const taken = [rock];
  const boxes = new Map<string, Box>();
  let clear = true;
  const wanted = items.map(({ key, element: item, at }) => {
    const { offsetWidth: w, offsetHeight: h } = item;
    const seen = toView(slidingAt(key) ?? at);
    return { key, box: { x: seen.x * width - w / 2, y: seen.y * height - h / 2, w, h } };
  });
  if (longestFirst) wanted.sort((a, b) => b.box.w - a.box.w);
  for (const { key, box } of wanted) {
    if (slidingAt(key) !== null) {
      boxes.set(key, settle(box, [rock]));
      continue;
    }
    const spot = settle(swollen(box, -PADDING), taken);
    const free = taken.every(other => apart(spot, other));
    const shown = free ? spot : settle(spot, [rock]);
    boxes.set(key, swollen(shown, PADDING));
    clear &&= free;
    taken.push(shown);
  }
  return { boxes, clear };
}

function fitted(items: readonly Item[], table: HTMLElement): ReadonlyMap<string, Box> {
  for (const scale of SCALES) {
    table.style.setProperty('--scale', String(scale));
    for (const longestFirst of [false, true]) {
      const { boxes, clear } = packed(items, table, longestFirst);
      if (clear) return boxes;
    }
  }
  return packed(items, table, false).boxes;
}

export function arrange(fresh: readonly Item[]): void {
  const table = area();
  const before = remember(table, ':scope > [data-key]', 'key');
  for (const { key, element: item } of fresh) item.dataset.key = key;
  const shown = renew(table, fresh.map(item => item.element));
  const items = fresh.map((item, index): Item => ({ ...item, element: entry(shown, index, 'table item') }));
  const boxes = fitted(items, table);
  for (const { key, element: item } of items) {
    const box = boxes.get(key);
    if (box === undefined) throw new Error(`${key} has no place on the table`);
    put(item, box);
    if (slidingAt(key) === null) glide(item, before.get(key), box);
  }
}
