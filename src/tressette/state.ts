import type { Thrown } from '../game/trick.ts';
import type { Call } from './calls.ts';

export type TressetteName = 'tressette' | 'tressette-a-perdere';
export type Phase = 'play' | 'taken' | 'scored' | 'over';

export interface Player {
  hand: number[];
  won: number[];
  called: number;
  score: number;
}

export interface Called {
  readonly seat: number;
  readonly call: Call;
}

export interface Count {
  readonly thirds: number;
  readonly last: boolean;
  readonly called: number;
  readonly points: number;
}

export interface Outcome {
  readonly counts: readonly Count[];
  readonly winners: readonly number[];
}

export interface Game {
  players: Player[];
  readonly quick: boolean;
  dealer: number;
  turn: number;
  phase: Phase;
  stock: number[];
  trick: Thrown[];
  drawn: Thrown[];
  calls: Called[];
  outcome: Outcome | null;
  ready: number[];
}
