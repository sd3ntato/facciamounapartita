import type { Place } from '../game/state.ts';
import { fraction, island, settle } from './area.ts';
import { LIVE_EVERY } from './channel.ts';
import { put } from './layout.ts';
import { toTable } from './perspective.ts';
import { changed, store } from './store.ts';

interface Slide {
  readonly key: string;
  readonly x: number;
  readonly y: number;
  readonly left: number;
  readonly top: number;
  readonly send: (at: Place) => void;
  sent: number;
}

let slide: Slide | null = null;

function follow(active: Slide, event: PointerEvent, held: boolean): Place | null {
  const item = document.querySelector<HTMLElement>(`[data-key="${active.key}"]`);
  if (item === null) {
    slide = null;
    store.sliding = null;
    return null;
  }
  const box = settle({ x: active.left + event.clientX - active.x, y: active.top + event.clientY - active.y, w: item.offsetWidth, h: item.offsetHeight }, island());
  put(item, box);
  const at = toTable(fraction(box.x + box.w / 2, box.y + box.h / 2));
  store.sliding = { key: active.key, at, held };
  return at;
}

export function slidable(item: HTMLElement, key: string, send: (at: Place) => void): HTMLElement {
  item.addEventListener('pointerdown', event => {
    if (event.button !== 0 || (event.target instanceof Element && event.target.closest('.own') !== null)) return;
    event.preventDefault();
    slide = { key, x: event.clientX, y: event.clientY, left: item.offsetLeft, top: item.offsetTop, send, sent: 0 };
  });
  return item;
}

export function wireSlide(): void {
  addEventListener('pointermove', event => {
    if (slide === null) return;
    const active = slide;
    const at = follow(active, event, true);
    if (at === null || event.timeStamp - active.sent < LIVE_EVERY) return;
    active.sent = event.timeStamp;
    active.send(at);
  });
  addEventListener('pointerup', event => {
    if (slide === null) return;
    const active = slide;
    const at = follow(active, event, false);
    if (at !== null) active.send(at);
    slide = null;
    changed();
  });
}
