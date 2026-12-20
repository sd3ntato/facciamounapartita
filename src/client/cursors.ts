import type { Pointer } from '../protocol.ts';
import { offer } from './channel.ts';
import { element, make } from './dom.ts';
import { back } from './face.ts';
import { store } from './store.ts';

const EVERY = 80;
const IDLE = 4000;
const REACH = 2;
const COLORS = ['#c8643c', '#3f7fbf', '#4f9a5a', '#9a5fb0', '#c29a2e', '#c2477a'] as const;

const timers = new Map<number, ReturnType<typeof setTimeout>>();
let sent = 0;

function area(): DOMRect {
  return element('melds', HTMLElement).getBoundingClientRect();
}

function cursorOf(seat: number, name: string): HTMLElement {
  const layer = element('cursors', HTMLElement);
  const found = layer.querySelector<HTMLElement>(`[data-seat="${String(seat)}"]`);
  if (found !== null) return found;
  const color = COLORS[seat % COLORS.length];
  if (color === undefined) throw new Error(`seat ${String(seat)} has no cursor colour`);
  const cursor = make('div', 'cursor', '');
  cursor.dataset.seat = String(seat);
  cursor.style.setProperty('--color', color);
  cursor.append(element('arrow', HTMLTemplateElement).content.cloneNode(true), back(), make('span', 'name', name));
  layer.append(cursor);
  return cursor;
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

function share(event: PointerEvent, now: boolean): void {
  const seated = store.view !== null && store.view.you !== null && store.view.table !== null;
  const box = area();
  if (!seated || box.width === 0 || (!now && event.timeStamp - sent < EVERY)) return;
  sent = event.timeStamp;
  const clamp = (value: number): number => Math.min(Math.max(value, -REACH), REACH);
  offer({ x: clamp((event.clientX - box.left) / box.width), y: clamp((event.clientY - box.top) / box.height), carrying: store.lifted !== null });
}

export function wireCursor(): void {
  addEventListener('pointermove', event => { share(event, false); });
  addEventListener('pointerup', event => { share(event, true); });
}
