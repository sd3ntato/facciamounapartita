import { card } from '../game/neapolitan.ts';
import { takes } from '../scopa/taking.ts';
import type { Play } from './moves.ts';

export interface Reach {
  readonly lying: readonly number[];
  readonly tops: readonly (number | null)[];
}

export function lootOf(tops: readonly (number | null)[], id: number, seat: number): number[] {
  return tops.flatMap((top, owner) => (owner !== seat && top !== null && card(top).rank === card(id).rank ? [owner] : []));
}

export function playsOf({ lying, tops }: Reach, id: number, seat: number): Play[] {
  const found: Play[] = [
    ...lootOf(tops, id, seat).map((from): Play => ({ type: 'steal', card: id, from })),
    ...takes({ lying, matta: [] }, id, 'scopa').map((take): Play => ({ type: 'lay', card: id, take })),
  ];
  return found.length > 0 ? found : [{ type: 'lay', card: id, take: [] }];
}
