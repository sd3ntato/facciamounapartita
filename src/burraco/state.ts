import { entry } from '../game/errors.ts';
import type { Draft } from '../game/laid.ts';
import type { Place } from '../geometry.ts';
import type { Meld } from '../game/meld.ts';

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

interface Spread {
  readonly melds: readonly Meld[];
  readonly owners: readonly number[];
}

export const SIDES = 2;

export function sideOf(seat: number): number {
  return seat % SIDES;
}

export function playerAt(game: Game, seat: number): Player {
  return entry(game.players, seat, 'player');
}

export function sideAt(game: Game, seat: number): Side {
  return entry(game.sides, sideOf(seat), 'side');
}

export function meldsOf({ melds, owners }: Spread, side: number): Meld[] {
  return melds.filter((_, index) => owners[index] === side);
}
