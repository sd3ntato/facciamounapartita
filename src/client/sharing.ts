import { PILES, type Pointer } from '../pointers.ts';
import { accompanied } from './alone.ts';
import { area, landing } from './area.ts';
import { LIVE_EVERY, offer } from './channel.ts';
import { element } from './dom.ts';
import { unit } from './perspective.ts';
import { store } from './store.ts';

let sent = 0;

function overPile(x: number, y: number): Pointer | null {
  for (const zone of PILES) {
    const box = document.getElementById(zone)?.getBoundingClientRect();
    if (box !== undefined && box.width > 0 && x >= box.left && x <= box.right && y >= box.top && y <= box.bottom)
      return { zone, x: unit((x - box.left) / box.width), y: unit((y - box.top) / box.height), carrying: false };
  }
  return null;
}

function point(event: PointerEvent): Pointer {
  const carrying = store.lifted !== null;
  const hand = element('hand', HTMLElement);
  const band = hand.getBoundingClientRect();
  const cards = [...hand.querySelectorAll('.card')];
  const first = cards.at(0)?.getBoundingClientRect();
  const last = cards.at(-1)?.getBoundingClientRect();
  if (first !== undefined && last !== undefined && event.clientY >= band.top && event.clientX >= first.left && event.clientX <= last.right)
    return { zone: 'hand', x: unit((event.clientX - first.left) / (last.right - first.left)), y: unit((event.clientY - band.top) / band.height), carrying };
  const over = carrying ? null : overPile(event.clientX, event.clientY);
  if (over !== null) return over;
  const at = landing(event.clientX, event.clientY);
  return { zone: 'table', x: at.x, y: at.y, carrying };
}

function share(event: PointerEvent, now: boolean): void {
  const seated = store.view !== null && store.view.you !== null && store.view.table !== null && accompanied(store.view);
  if (!seated || area().clientWidth === 0 || (!now && event.timeStamp - sent < LIVE_EVERY)) return;
  sent = event.timeStamp;
  offer(point(event));
}

export function wireCursor(): void {
  addEventListener('pointermove', event => { share(event, false); });
  addEventListener('pointerup', event => { share(event, true); });
}
