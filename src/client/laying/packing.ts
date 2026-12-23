import { type Box, clamp } from '../../geometry.ts';

export type Order = 'placed' | 'longest' | 'gathered';

export interface Wanted {
  readonly key: string;
  readonly box: Box;
  readonly held: boolean;
}

export interface Packed {
  readonly boxes: ReadonlyMap<string, Box>;
  readonly clear: boolean;
}

const PADDING = 4;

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

export function settled(wanted: Box, taken: readonly Box[], width: number, height: number): Box {
  const x = clamp(wanted.x, 0, Math.max(width - wanted.w, 0));
  const y = clamp(wanted.y, 0, Math.max(height - wanted.h, 0));
  return outside({ ...wanted, x, y }, taken, width, height);
}

export function packed(wanted: readonly Wanted[], rock: Box, width: number, height: number, order: Order): Packed {
  const taken = [rock];
  const boxes = new Map<string, Box>();
  let clear = true;
  for (const { key, box, held } of order === 'placed' ? wanted : [...wanted].sort((a, b) => b.box.w - a.box.w)) {
    if (held) {
      boxes.set(key, settled(box, [rock], width, height));
      continue;
    }
    const inner = swollen(box, -PADDING);
    const spot = settled(order === 'gathered' ? { ...inner, x: 0, y: 0 } : inner, taken, width, height);
    const free = taken.every(other => apart(spot, other));
    const shown = free ? spot : settled(inner, [rock], width, height);
    boxes.set(key, swollen(shown, PADDING));
    clear &&= free;
    taken.push(shown);
  }
  return { boxes, clear };
}
