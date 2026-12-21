import { type Place, REACH } from '../game/state.ts';
import { store } from './store.ts';

export function seatAngle(): number {
  const view = store.view;
  if (view === null || view.you === null) return 0;
  return (2 * Math.PI * view.you) / view.seats.length;
}

export function clamp(value: number, low: number, high: number): number {
  return Math.min(Math.max(value, low), high);
}

export function unit(value: number): number {
  return clamp(value, 0, 1);
}

function rotate(at: Place, angle: number, low: number, high: number): Place {
  const u = at.x * 2 - 1;
  const w = at.y * 2 - 1;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { x: clamp((u * cos - w * sin + 1) / 2, low, high), y: clamp((u * sin + w * cos + 1) / 2, low, high) };
}

export function toTable(seen: Place): Place {
  return rotate(seen, seatAngle(), -REACH, 1 + REACH);
}

export function toView(shared: Place): Place {
  return rotate(shared, -seatAngle(), 0, 1);
}
