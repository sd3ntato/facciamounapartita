import type { Place } from '../game/state.ts';
import { store } from './store.ts';

export function seatAngle(): number {
  const view = store.view;
  if (view === null || view.you === null) return 0;
  return (2 * Math.PI * view.you) / view.seats.length;
}

function unit(value: number): number {
  return Math.min(Math.max(value, 0), 1);
}

function rotate(at: Place, angle: number): Place {
  const u = at.x * 2 - 1;
  const w = at.y * 2 - 1;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { x: unit((u * cos - w * sin + 1) / 2), y: unit((u * sin + w * cos + 1) / 2) };
}

export function toTable(seen: Place): Place {
  return rotate(seen, seatAngle());
}

export function toView(shared: Place): Place {
  return rotate(shared, -seatAngle());
}
