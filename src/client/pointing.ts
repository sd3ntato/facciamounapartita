import type { Place } from '../geometry.ts';
import type { Pointer, Zone } from '../pointers.ts';
import { area } from './area.ts';
import { toView } from './perspective.ts';

function onFan(seat: number, u: number, v: number): Place | null {
  const fan = document.querySelector(`.seats .seat[data-seat="${String(seat)}"] .fan`);
  const side = fan?.closest('.seats')?.id;
  if (fan === null || side === undefined) return null;
  const box = fan.getBoundingClientRect();
  if (side === 'left') return { x: box.right - v * box.width, y: box.top + u * box.height };
  if (side === 'right') return { x: box.left + v * box.width, y: box.bottom - u * box.height };
  if (side === 'below') return { x: box.left + u * box.width, y: box.top + v * box.height };
  return { x: box.right - u * box.width, y: box.bottom - v * box.height };
}

function onPile(zone: Zone, { x, y }: Pointer): Place | null {
  const box = document.getElementById(zone)?.getBoundingClientRect();
  return box === undefined || box.width === 0 ? null : { x: box.left + x * box.width, y: box.top + y * box.height };
}

export function whereIs(seat: number, pointer: Pointer): Place | null {
  if (pointer.zone === 'hand') return onFan(seat, pointer.x, pointer.y);
  if (pointer.zone !== 'table') return onPile(pointer.zone, pointer);
  const box = area().getBoundingClientRect();
  const seen = toView(pointer);
  return { x: box.left + seen.x * box.width, y: box.top + seen.y * box.height };
}
