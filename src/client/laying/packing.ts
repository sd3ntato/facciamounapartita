import type { Box } from '../../geometry.ts';

export function apart(a: Box, b: Box): boolean {
  return a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
}

export function swollen({ x, y, w, h }: Box, by: number): Box {
  return { x: x - by, y: y - by, w: w + 2 * by, h: h + 2 * by };
}

export function outside(box: Box, taken: readonly Box[], width: number, height: number): Box {
  const free = (spot: Box): boolean => taken.every(other => apart(spot, other));
  if (free(box)) return box;
  const columns = [box.x, 0, width - box.w, ...taken.flatMap(other => [other.x - box.w, other.x + other.w])].filter(x => x >= 0 && x + box.w <= width);
  const rows = [box.y, 0, height - box.h, ...taken.flatMap(other => [other.y - box.h, other.y + other.h])].filter(y => y >= 0 && y + box.h <= height);
  const shift = (spot: Box): number => Math.abs(spot.x - box.x) + Math.abs(spot.y - box.y);
  const spots = columns.flatMap(x => rows.map(y => ({ ...box, x, y }))).filter(free);
  return spots.reduce((best, spot) => shift(spot) < shift(best) ? spot : best, spots[0] ?? box);
}
