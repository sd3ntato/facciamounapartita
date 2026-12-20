import { offer } from './channel.ts';
import { area } from './cursors.ts';
import { store } from './store.ts';

const EVERY = 80;
const REACH = 2;

let sent = 0;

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
