import type { Place } from '../../geometry.ts';
import { LIVE_EVERY } from '../channel.ts';
import { THRESHOLD } from '../drag.ts';
import { begin, holding } from '../gesture.ts';
import { follow, restored, type Slide } from './sliding.ts';
import { changed } from '../store.ts';

let slide: Slide | null = null;

function stirred(active: Slide, event: PointerEvent): boolean {
  active.moved ||= Math.hypot(event.clientX - active.x, event.clientY - active.y) >= THRESHOLD;
  return active.moved;
}

function move(event: PointerEvent): void {
  const active = slide;
  if (active === null || !holding(event) || !stirred(active, event)) return;
  const at = follow(active, event, true);
  if (at === null) slide = null;
  if (at === null || event.timeStamp - active.sent < LIVE_EVERY) return;
  active.sent = event.timeStamp;
  active.send(at, true);
}

function finish(event: PointerEvent, dropped: boolean): void {
  const active = slide;
  if (active === null) return;
  slide = null;
  if (!active.moved) return;
  const at = dropped ? follow(active, event, false) : restored(active);
  if (at !== null) active.send(at, false);
  changed();
}

export function slidable(item: HTMLElement, key: string, origin: Place, send: (at: Place, live: boolean) => void): HTMLElement {
  item.dataset.origin = `${String(origin.x)} ${String(origin.y)}`;
  item.addEventListener('pointerdown', event => {
    if (event.target instanceof Element && event.target.closest('.own') !== null) return;
    if (!begin(event, finish)) return;
    slide = { key, origin, x: event.clientX, y: event.clientY, left: item.offsetLeft, top: item.offsetTop, send, sent: 0, moved: false };
  });
  return item;
}

export function wireSlide(): void {
  addEventListener('pointermove', move);
}
