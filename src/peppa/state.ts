import type { Thrown } from '../game/trick.ts';

export type Phase = 'give' | 'play' | 'taken' | 'scored' | 'over';

export interface Player {
  hand: number[];
  won: number[];
  places: number[];
  received: number[];
  score: number;
}

export interface Outcome {
  readonly taken: readonly number[];
  readonly points: readonly number[];
  readonly sweeper: number | null;
  readonly winners: readonly number[];
}

export interface Game {
  players: Player[];
  readonly quick: boolean;
  readonly step: number;
  dealer: number;
  turn: number;
  phase: Phase;
  stock: number[];
  trick: Thrown[];
  outcome: Outcome | null;
  ready: number[];
}
