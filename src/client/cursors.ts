import { HOTSPOT, POINTER_COLORS, pointerFile } from '../pointers.ts';
import type { Pointer } from '../pointers.ts';
import { element, make } from './dom.ts';
import { back } from './face.ts';
import { whereIs } from './pointing.ts';
import { store } from './store.ts';

const IDLE = 4000;
const WARP = 260;

const timers = new Map<number, ReturnType<typeof setTimeout>>();

function cursorOf(seat: number, name: string): HTMLElement {
  const layer = element('cursors', HTMLElement);
  const found = layer.querySelector<HTMLElement>(`[data-seat="${String(seat)}"]`);
  if (found?.dataset.name === name) return found;
  found?.remove();
  const color = POINTER_COLORS[seat];
  if (color === undefined) throw new Error(`seat ${String(seat)} has no pointer colour`);
  const cursor = make('div', 'cursor', '');
  cursor.dataset.seat = String(seat);
  cursor.dataset.name = name;
  cursor.style.setProperty('--color', color);
  const arrow = make('img', 'arrow', '');
  arrow.src = pointerFile(seat);
  arrow.alt = '';
  const body = make('div', 'body', '');
  body.append(back(), arrow, make('span', 'name', name));
  cursor.append(body);
  layer.append(cursor);
  return cursor;
}

function warp(cursor: HTMLElement): void {
  cursor.getBoundingClientRect();
  cursor.classList.remove('warp');
  cursor.firstElementChild?.animate([{ scale: '0.2', opacity: 0 }, { scale: '1.25', opacity: 1, offset: 0.7 }, { scale: '1', opacity: 1 }], { duration: WARP, easing: 'ease-out' });
}

export function pointerBox(seat: number): DOMRect | null {
  const cursor = element('cursors', HTMLElement).querySelector<HTMLElement>(`[data-seat="${String(seat)}"][data-zone="table"]:not(.idle)`);
  return cursor?.querySelector('.arrow')?.getBoundingClientRect() ?? null;
}

export function usePointer(seat: number | null): void {
  element('game', HTMLElement).style.cursor = seat === null ? '' : `url(${pointerFile(seat)}) ${HOTSPOT}, default`;
}

export function showCursor(seat: number, pointer: Pointer): void {
  const name = store.view?.seats[seat]?.name;
  if (name === undefined) return;
  const cursor = cursorOf(seat, name);
  const spot = whereIs(seat, pointer);
  clearTimeout(timers.get(seat));
  cursor.classList.toggle('idle', spot === null);
  if (spot === null) return;
  const jumped = cursor.dataset.zone !== undefined && cursor.dataset.zone !== pointer.zone;
  cursor.dataset.zone = pointer.zone;
  cursor.classList.toggle('warp', jumped);
  cursor.style.transform = `translate(${String(spot.x)}px, ${String(spot.y)}px)`;
  if (jumped) warp(cursor);
  cursor.classList.toggle('carrying', pointer.carrying);
  timers.set(seat, setTimeout(() => { cursor.classList.add('idle'); }, IDLE));
}
