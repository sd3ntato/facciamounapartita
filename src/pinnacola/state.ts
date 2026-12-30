import { entry } from '../game/errors.ts';
import type { Draft } from '../game/laid.ts';
import type { Meld } from '../game/meld.ts';
import { sideOf } from '../game/sides.ts';
import type { Place } from '../geometry.ts';

export type Phase = 'draw' | 'play' | 'scored' | 'over';

export interface Player {
  hand: number[];
}

export interface Side {
  score: number;
}

export interface Count {
  readonly cards: number;
  readonly doubled: number;
  readonly pokers: number;
  readonly grand: number;
  readonly closing: number;
  readonly held: number;
  readonly unlaid: number;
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
  melds: Meld[];
  places: Place[];
  owners: number[];
  draft: Draft[];
  must: number[];
  fresh: boolean;
  before: Game | null;
  outcome: Outcome | null;
  ready: number[];
}

export function playerAt(game: Game, seat: number): Player {
  return entry(game.players, seat, 'player');
}

export function sideAt(game: Game, seat: number): Side {
  return entry(game.sides, sideOf(seat), 'side');
}
