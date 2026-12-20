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

export function outside(box: Box, rock: Box, width: number, height: number): Box {
  if (apart(box, rock)) return box;
  const spots = [
    { ...box, x: rock.x - box.w - GAP },
    { ...box, x: rock.x + rock.w + GAP },
    { ...box, y: rock.y - box.h - GAP },
    { ...box, y: rock.y + rock.h + GAP },
  ].filter(spot => spot.x >= 0 && spot.y >= 0 && spot.x + spot.w <= width && spot.y + spot.h <= height);
  const shift = (spot: Box): number => Math.abs(spot.x - box.x) + Math.abs(spot.y - box.y);
  return spots.reduce((best, spot) => shift(spot) < shift(best) ? spot : best, spots[0] ?? box);
}
