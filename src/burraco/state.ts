import { entry } from '../game/errors.ts';
import type { Draft } from '../game/laid.ts';
import type { Place } from '../geometry.ts';
import type { Meld } from '../game/meld.ts';
import { homeOf } from '../game/sides.ts';

export type Phase = 'draw' | 'play' | 'scored' | 'over';

export interface Player {
  hand: number[];
}

export interface Side {
  pot: boolean;
  score: number;
}

export interface Count {
  readonly cards: number;
  readonly clean: number;
  readonly dirty: number;
  readonly closing: number;
  readonly potless: number;
  readonly shared: number;
  readonly held: number;
  readonly points: number;
}

export interface Outcome {
  readonly closer: number | null;
  readonly counts: readonly Count[];
  readonly winners: readonly number[];
}

export interface Game {
  players: Player[];
  sides: Side[];
  alone: number | null;
  quick: boolean;
  dealer: number;
  turn: number;
  phase: Phase;
  stock: number[];
  pile: number[];
  pots: number[][];
  melds: Meld[];
  places: Place[];
  owners: number[];
  draft: Draft[];
  barred: number | null;
  idle: number;
  outcome: Outcome | null;
  ready: number[];
}

export function playerAt(game: Game, seat: number): Player {
  return entry(game.players, seat, 'player');
}

export const THREE = 3;

export function teamOf({ sides, alone }: Pick<Game, 'alone'> & { readonly sides: readonly unknown[] }, seat: number): number {
  const home = homeOf(seat, sides);
  if (alone === null || seat === alone) return home;
  return Math.min(...[...sides.keys()].filter(side => side !== alone));
}

export function sideAt(game: Game, seat: number): Side {
  return entry(game.sides, teamOf(game, seat), 'side');
}
