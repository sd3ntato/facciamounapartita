import type { Thrown } from '../game/trick.ts';
import type { Melds } from './melds.ts';

export type Phase = 'bury' | 'play' | 'taken' | 'scored' | 'over';

export interface Player {
  hand: number[];
  won: number[];
  tricks: number;
  declared: Melds | null;
  score: number;
}

export interface Side {
  readonly cards: number;
  readonly last: number;
  readonly melds: Melds;
  readonly declared: number;
  readonly gain: number;
}

export interface Outcome {
  readonly sides: readonly Side[];
  readonly winners: readonly number[];
}

export interface Game {
  players: Player[];
  readonly quick: boolean;
  readonly dealer: number;
  turn: number;
  phase: Phase;
  stock: number[];
  trick: Thrown[];
  outcome: Outcome | null;
  ready: number[];
}
