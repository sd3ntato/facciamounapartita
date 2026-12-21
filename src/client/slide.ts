import type { Place } from '../game/state.ts';
import { LIVE_EVERY } from './channel.ts';
import { follow, type Slide, THRESHOLD } from './sliding.ts';
import { changed, store } from './store.ts';

let slide: Slide | null = null;

function stirred(active: Slide, event: PointerEvent): boolean {
  active.moved ||= Math.hypot(event.clientX - active.x, event.clientY - active.y) >= THRESHOLD;
  return active.moved;
}

function move(event: PointerEvent): void {
  const active = slide;
  if (active?.pointer !== event.pointerId || !stirred(active, event)) return;
  const at = follow(active, event, true);
  if (at === null) slide = null;
  if (at === null || event.timeStamp - active.sent < LIVE_EVERY) return;
  active.sent = event.timeStamp;
  active.send(at, true);
}

function finish(event: PointerEvent, dropped: boolean): void {
  const active = slide;
  if (active?.pointer !== event.pointerId) return;
  slide = null;
  if (!active.moved) return;
  const at = dropped ? follow(active, event, false) : null;
  if (at !== null) active.send(at, false);
  if (!dropped) store.sliding = null;
  changed();
}

export function slidable(item: HTMLElement, key: string, send: (at: Place, live: boolean) => void): HTMLElement {
  item.addEventListener('pointerdown', event => {
    if (event.button !== 0 || (slide !== null && slide.pointer !== event.pointerId)) return;
    if (event.target instanceof Element && event.target.closest('.own') !== null) return;
    event.preventDefault();
    finish(event, false);
    slide = { pointer: event.pointerId, key, x: event.clientX, y: event.clientY, left: item.offsetLeft, top: item.offsetTop, send, sent: 0, moved: false };
  });
  return item;
}

export function wireSlide(): void {
  addEventListener('pointermove', move);
  addEventListener('pointerup', event => { finish(event, true); });
  addEventListener('pointercancel', event => { finish(event, false); });
}
