import type { Place } from '../game/state.ts';
import { fraction, put } from './layout.ts';
import { changed, store } from './store.ts';

const EVERY = 100;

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

function follow(active: Slide, event: PointerEvent): Place {
  const left = active.left + event.clientX - active.x;
  const top = active.top + event.clientY - active.y;
  const item = document.querySelector<HTMLElement>(`[data-key="${active.key}"]`);
  if (item !== null) put(item, left, top);
  const at = fraction(left, top);
  store.sliding = { key: active.key, at };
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
    const at = follow(slide, event);
    if (event.timeStamp - slide.sent < EVERY) return;
    slide.sent = event.timeStamp;
    slide.send(at);
  });
  addEventListener('pointerup', event => {
    if (slide === null) return;
    slide.send(follow(slide, event));
    slide = null;
    changed();
  });
}
