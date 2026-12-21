import { entry } from '../game/errors.ts';
import type { Meld } from '../game/meld.ts';
import type { Place } from '../game/state.ts';
import { clamp, rotate } from '../rotation.ts';
import type { TableView } from '../views.ts';

interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

interface Laid {
  readonly at: Place;
  readonly cards: number;
}

const WIDTH = 270;
const HEIGHT = 520;
const TALL = 73;
const NARROWEST = 39;
const STEP = 17;
const PILES: Box = { x: 79, y: 210, w: 112, h: 100 };
const STOPS = [0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95];
const GRID = STOPS.flatMap(y => STOPS.map(x => ({ x, y })));

function seen({ at, cards }: Laid, angle: number): Box {
  const { x, y } = rotate(at, -angle, 0, 1);
  const w = NARROWEST + STEP * cards;
  return { x: clamp(x * WIDTH - w / 2, 0, WIDTH - w), y: clamp(y * HEIGHT - TALL / 2, 0, HEIGHT - TALL), w, h: TALL };
}

function covered(a: Box, b: Box): number {
  const across = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const down = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return Math.max(across, 0) * Math.max(down, 0);
}

function freest(cards: number, laid: readonly Laid[], angles: readonly number[]): Place {
  const views = angles.map(angle => ({ angle, boxes: [PILES, ...laid.map(other => seen(other, angle))] }));
  const cost = (at: Place): number => {
    const hidden = views.reduce((total, { angle, boxes }) => total + boxes.reduce((sum, box) => sum + covered(seen({ at, cards }, angle), box), 0), 0);
    return hidden - Math.min(1, ...laid.map(other => Math.hypot(other.at.x - at.x, other.at.y - at.y)));
  };
  const [first, ...others] = GRID.map(at => ({ at, cost: cost(at) }));
  if (first === undefined) throw new Error('the grid has no spots');
  return others.reduce((best, spot) => (spot.cost < best.cost ? spot : best), first).at;
}

export function spots(table: TableView, groups: readonly Meld[], watching: readonly number[]): Place[] {
  const angles = watching.map(seat => (2 * Math.PI * seat) / table.players.length);
  const laid = table.melds.map((meld, index): Laid => ({ at: entry(table.places, index, 'meld place'), cards: meld.cards.length }));
  for (const group of groups) laid.push({ at: freest(group.cards.length, laid, angles), cards: group.cards.length });
  return laid.slice(table.melds.length).map(({ at }) => at);
}
