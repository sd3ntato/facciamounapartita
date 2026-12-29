import { entry } from '../game/errors.ts';
import type { Draft } from '../game/laid.ts';
import type { SetMeld } from '../game/meld.ts';
import { sideOf } from '../game/sides.ts';
import type { Place } from '../geometry.ts';

export type Phase = 'draw' | 'play' | 'scored' | 'over';

export interface Player {
  hand: number[];
  laid: boolean;
}

export interface Side {
  threes: number[];
  score: number;
}

export interface Count {
  readonly cards: number;
  readonly natural: number;
  readonly mixed: number;
  readonly threes: number;
  readonly closing: number;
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
  frozen: boolean;
  melds: SetMeld[];
  places: Place[];
  owners: number[];
  draft: Draft[];
  begun: number;
  shared: boolean;
  outcome: Outcome | null;
  ready: number[];
}

export function playerAt(game: Game, seat: number): Player {
  return entry(game.players, seat, 'player');
}

export function sideAt(game: Game, seat: number): Side {
  return entry(game.sides, sideOf(seat), 'side');
}
