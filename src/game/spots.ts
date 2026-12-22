import { entry } from './errors.ts';
import type { Group } from './laid.ts';
import type { Place } from '../geometry.ts';
import { angleOf, type Box, clamp, rotate } from '../geometry.ts';

export interface Sides {
  readonly own: number;
  readonly watching: readonly number[];
}

interface Spread {
  readonly players: readonly unknown[];
  readonly melds: readonly Group[];
  readonly places: readonly Place[];
}

interface Covered {
  readonly at: Place;
  readonly cards: number;
}

const WIDTH = 270;
const HEIGHT = 520;
const TALL = 73;
const NARROWEST = 39;
const STEP = 17;
const PILES: Box = { x: 79, y: 210, w: 112, h: 100 };
const COVERING = 9;
const OWN_SIDE = 0.1;
const APART = 0.03;
const STOPS = [0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95];
const GRID = STOPS.flatMap(y => STOPS.map(x => ({ x, y })));

function seen({ at, cards }: Covered, angle: number): Box {
  const { x, y } = rotate(at, -angle, 0, 1);
  const w = NARROWEST + STEP * cards;
  return { x: clamp(x * WIDTH - w / 2, 0, WIDTH - w), y: clamp(y * HEIGHT - TALL / 2, 0, HEIGHT - TALL), w, h: TALL };
}

function hidden(a: Box, b: Box): number {
  const across = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const down = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return COVERING * ((Math.max(across, 0) * Math.max(down, 0)) / (a.w * a.h)) ** 2;
}

function freest(cards: number, laid: readonly Covered[], { own, watching }: Sides): Place {
  const views = watching.map(angle => ({ angle, boxes: [PILES, ...laid.map(other => seen(other, angle))] }));
  const cost = (at: Place): number => {
    const lost = views.reduce((total, { angle, boxes }) => total + boxes.reduce((sum, box) => sum + hidden(seen({ at, cards }, angle), box), 0), 0);
    return lost - OWN_SIDE * rotate(at, -own, 0, 1).y - APART * Math.min(1, ...laid.map(other => Math.hypot(other.at.x - at.x, other.at.y - at.y)));
  };
  const [first, ...others] = GRID.map(at => ({ at, cost: cost(at) }));
  if (first === undefined) throw new Error('the grid has no spots');
  return others.reduce((best, spot) => (spot.cost < best.cost ? spot : best), first).at;
}

export function spots(table: Spread, groups: readonly Group[], sides: Sides): Place[] {
  const turned = (seat: number): number => angleOf(seat, table.players.length);
  const angles = { own: turned(sides.own), watching: sides.watching.map(turned) };
  const laid = table.melds.map((meld, index): Covered => ({ at: entry(table.places, index, 'meld place'), cards: meld.cards.length }));
  for (const group of groups) laid.push({ at: freest(group.cards.length, laid, angles), cards: group.cards.length });
  return laid.slice(table.melds.length).map(({ at }) => at);
}
