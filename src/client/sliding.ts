import type { Place } from '../game/state.ts';
import { fraction, island, settle } from './area.ts';
import { put } from './layout.ts';
import { toTable } from './perspective.ts';
import { store } from './store.ts';

export interface Slide {
  readonly key: string;
  readonly origin: Place;
  readonly x: number;
  readonly y: number;
  readonly left: number;
  readonly top: number;
  readonly send: (at: Place, live: boolean) => void;
  sent: number;
  moved: boolean;
}

export const THRESHOLD = 6;

function shown(key: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-key="${key}"]`);
}

export function restored(active: Slide): Place | null {
  store.sliding = null;
  return shown(active.key) === null ? null : active.origin;
}

export function follow(active: Slide, event: PointerEvent, held: boolean): Place | null {
  const item = shown(active.key);
  if (item === null) {
    store.sliding = null;
    return null;
  }
  const box = settle({ x: active.left + event.clientX - active.x, y: active.top + event.clientY - active.y, w: item.offsetWidth, h: item.offsetHeight }, island());
  put(item, box);
  const at = toTable(fraction(box.x + box.w / 2, box.y + box.h / 2));
  store.sliding = { key: active.key, at, held };
  return at;
}
