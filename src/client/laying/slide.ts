import type { Place } from '../../geometry.ts';
import { accompanied } from '../alone.ts';
import { LIVE_EVERY } from '../channel.ts';
import { keepEdge } from '../edge.ts';
import { begin, holding, THRESHOLD } from '../gesture.ts';
import { follow, restored, type Slide } from './sliding.ts';
import { changed, store } from '../store.ts';

const origins = new Map<string, Place>();

let slide: Slide | null = null;

function originOf(key: string): Place {
  const origin = origins.get(key);
  if (origin === undefined) throw new Error(`${key} has no place to go back to`);
  return origin;
}

function stirred(active: Slide, event: PointerEvent): boolean {
  active.moved ||= Math.hypot(event.clientX - active.x, event.clientY - active.y) >= THRESHOLD;
  return active.moved;
}

function move(event: PointerEvent): void {
  const active = slide;
  if (active === null || !holding(event) || !stirred(active, event)) return;
  const at = follow(active, event, true);
  if (at === null) slide = null;
  if (at === null || store.view === null || !accompanied(store.view) || event.timeStamp - active.sent < LIVE_EVERY) return;
  active.sent = event.timeStamp;
  active.send(at, true);
}

function finish(event: PointerEvent, dropped: boolean): void {
  const active = slide;
  if (active === null) return;
  slide = null;
  if (!active.moved) {
    if (active.edged && dropped && event.target instanceof HTMLElement) event.target.click();
    return;
  }
  const at = dropped ? follow(active, event, false) : restored(active);
  if (at !== null) active.send(at, false);
  changed();
}

export function slidable(item: HTMLElement, key: string, origin: Place, send: (at: Place, live: boolean) => void): HTMLElement {
  origins.set(key, origin);
  item.dataset.slides = '';
  item.addEventListener('pointerdown', event => {
    if (event.target instanceof Element && event.target.closest('.own') !== null) return;
    if (!begin(event, finish)) return;
    slide = { key, origin: originOf(key), x: event.clientX, y: event.clientY, left: item.offsetLeft, top: item.offsetTop, send, sent: 0, moved: false, edged: false };
  });
  keepEdge(item, () => {
    if (slide === null) return false;
    slide.edged = true;
    return true;
  });
  return item;
}

export function wireSlide(): void {
  addEventListener('pointermove', move);
}
