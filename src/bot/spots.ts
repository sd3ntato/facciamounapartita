import type { Place } from '../game/state.ts';

const COLUMNS = [0.15, 0.85, 0.5, 0.32, 0.68];
const ROWS = [0.9, 0.1, 0.5, 0.3, 0.7];
const CENTRE = { x: 0.5, y: 0.5 };
const ISLAND = 0.25;

function distance(one: Place, two: Place): number {
  return Math.hypot(one.x - two.x, one.y - two.y);
}

const GRID = ROWS.flatMap(y => COLUMNS.map(x => ({ x, y }))).filter(at => distance(at, CENTRE) >= ISLAND);

function room(at: Place, busy: readonly Place[]): number {
  return Math.min(...busy.map(other => distance(at, other)));
}

export function spots(busy: readonly Place[], count: number): Place[] {
  if (count === 0) return [];
  const free = GRID.reduce((best, at) => (room(at, busy) > room(best, busy) ? at : best));
  return [free, ...spots([...busy, free], count - 1)];
}
