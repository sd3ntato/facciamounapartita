import { HOTSPOT, POINTER_COLORS, pointerFile } from '../pointers.ts';
import type { Pointer } from '../protocol.ts';
import { element, make } from './dom.ts';
import { back } from './face.ts';
import { store } from './store.ts';

const IDLE = 4000;

const timers = new Map<number, ReturnType<typeof setTimeout>>();

export function area(): DOMRect {
  return element('melds', HTMLElement).getBoundingClientRect();
}

function cursorOf(seat: number, name: string): HTMLElement {
  const layer = element('cursors', HTMLElement);
  const found = layer.querySelector<HTMLElement>(`[data-seat="${String(seat)}"]`);
  if (found !== null) return found;
  const color = POINTER_COLORS[seat];
  if (color === undefined) throw new Error(`seat ${String(seat)} has no pointer colour`);
  const cursor = make('div', 'cursor', '');
  cursor.dataset.seat = String(seat);
  cursor.style.setProperty('--color', color);
  const arrow = make('img', 'arrow', '');
  arrow.src = pointerFile(seat);
  arrow.alt = '';
  cursor.append(back(), arrow, make('span', 'name', name));
  layer.append(cursor);
  return cursor;
}

export function usePointer(seat: number | null): void {
  element('game', HTMLElement).style.cursor = seat === null ? '' : `url(${pointerFile(seat)}) ${HOTSPOT}, default`;
}

export function showCursor(seat: number, pointer: Pointer): void {
  const name = store.view?.seats[seat]?.name;
  if (name === undefined) return;
  const box = area();
  const cursor = cursorOf(seat, name);
  cursor.style.transform = `translate(${String(box.left + pointer.x * box.width)}px, ${String(box.top + pointer.y * box.height)}px)`;
  cursor.classList.toggle('carrying', pointer.carrying);
  cursor.classList.remove('idle');
  clearTimeout(timers.get(seat));
  timers.set(seat, setTimeout(() => { cursor.classList.add('idle'); }, IDLE));
}
