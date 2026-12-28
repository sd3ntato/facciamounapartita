import type { Thrown } from '../game/trick.ts';

export type Phase = 'call' | 'passed' | 'name' | 'play' | 'taken' | 'scored' | 'over';

export interface Offer {
  readonly rank: number;
  readonly points: number;
}

export interface Best extends Offer {
  readonly seat: number;
}

export interface Player {
  hand: number[];
  won: number[];
  offer: Offer | null;
  passed: boolean;
  score: number;
}

export interface Outcome {
  readonly points: number;
  readonly made: boolean;
  readonly swept: boolean;
  readonly changes: readonly number[];
  readonly winners: readonly number[];
}

export interface Game {
  players: Player[];
  readonly quick: boolean;
  readonly round: number;
  readonly dealer: number;
  turn: number;
  phase: Phase;
  best: Best | null;
  called: number | null;
  partner: number | null;
  trick: Thrown[];
  outcome: Outcome | null;
  ready: number[];
}
