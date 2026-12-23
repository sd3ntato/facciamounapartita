import type { Box, Place } from '../../geometry.ts';
import { entry } from '../../game/errors.ts';
import type { Laid } from '../../game/laid.ts';
import { area } from '../area.ts';
import { island, within } from './felt.ts';
import { LIVE_EVERY } from '../channel.ts';
import { shift } from '../motion.ts';
import { toView } from '../perspective.ts';
import { remember } from '../remember.ts';
import { renew } from '../renewing.ts';
import { type Order, type Packed, packed, type Wanted } from './packing.ts';
import { laying } from './laying.ts';

export interface Item {
  readonly key: string;
  readonly element: HTMLElement;
  readonly at: Place;
}

const GLIDE = 'glide';
const LOOSE = 0.55;
const TIGHT = 0.7;
const FITS = [[1, LOOSE], [0.9, LOOSE], [0.8, LOOSE], [0.7, LOOSE], [0.7, TIGHT], [0.6, TIGHT], [0.5, TIGHT], [0.42, TIGHT]] as const;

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

function measuredOn(items: readonly Item[], table: HTMLElement, order: Order): Packed {
  const { clientWidth: width, clientHeight: height } = table;
  const wanted = items.map(({ key, element: { offsetWidth: w, offsetHeight: h }, at }): Wanted => {
    const sliding = slidingAt(key);
    const seen = toView(sliding ?? at);
    return { key, box: { x: seen.x * width - w / 2, y: seen.y * height - h / 2, w, h }, held: sliding !== null };
  });
  return packed(wanted, island(), width, height, order);
}

function fitted(items: readonly Item[], table: HTMLElement): ReadonlyMap<string, Box> {
  for (const [scale, lap] of FITS) {
    table.style.setProperty('--scale', String(scale));
    table.style.setProperty('--lap', String(lap));
    for (const order of ['placed', 'longest'] as const) {
      const { boxes, clear } = measuredOn(items, table, order);
      if (clear) return boxes;
    }
  }
  return measuredOn(items, table, 'gathered').boxes;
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
