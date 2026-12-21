import { type Place, REACH } from '../game/state.ts';
import { angleOf, clamp, rotate } from '../geometry.ts';
import { store } from './store.ts';

export function seatAngle(): number {
  const view = store.view;
  if (view === null || view.you === null) return 0;
  return angleOf(view.you, view.seats.length);
}

export function unit(value: number): number {
  return clamp(value, 0, 1);
}

export function toTable(seen: Place): Place {
  return rotate(seen, seatAngle(), -REACH, 1 + REACH);
}

export function toView(shared: Place): Place {
  return rotate(shared, -seatAngle(), 0, 1);
}
