import type { Place } from '../game/state.ts';

const STEP = 12;
const GAP = 10;

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

function apart(a: Box, b: Box): boolean {
  return a.x + a.w + GAP <= b.x || b.x + b.w + GAP <= a.x || a.y + a.h + GAP <= b.y || b.y + b.h + GAP <= a.y;
}

export function free(boxes: readonly Box[], w: number, h: number, width: number): Place {
  for (let y = 0; ; y += STEP)
    for (let x = 0; x === 0 || x + w <= width; x += STEP)
      if (boxes.every(box => apart(box, { x, y, w, h }))) return { x, y };
}
