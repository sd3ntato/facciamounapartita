export const REACH = (Math.SQRT2 - 1) / 2;

export interface Place {
  readonly x: number;
  readonly y: number;
}

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export function clamp(value: number, low: number, high: number): number {
  return Math.min(Math.max(value, low), high);
}

export function angleOf(seat: number, seats: number): number {
  return (2 * Math.PI * seat) / seats;
}

export function rotate(at: Place, angle: number, low: number, high: number): Place {
  const u = at.x * 2 - 1;
  const w = at.y * 2 - 1;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { x: clamp((u * cos - w * sin + 1) / 2, low, high), y: clamp((u * sin + w * cos + 1) / 2, low, high) };
}
