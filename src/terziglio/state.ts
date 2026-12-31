import type { Thrown } from '../game/trick.ts';
import type { Contract } from './moves.ts';

export type Phase = 'call' | 'passed' | 'ask' | 'repay' | 'monte' | 'bury' | 'play' | 'taken' | 'scored' | 'over';

export interface Best {
  readonly seat: number;
  readonly contract: Contract;
}

export interface Player {
  hand: number[];
  won: number[];
  offer: Contract | null;
  passed: boolean;
  score: number;
}

export interface Asked {
  readonly card: number;
  readonly holder: number | null;
}

export interface Outcome {
  readonly thirds: number;
  readonly made: boolean;
  readonly swept: boolean;
  readonly last: number;
  readonly buried: readonly number[];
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
  asked: Asked | null;
  stock: number[];
  monte: number[];
  trick: Thrown[];
  outcome: Outcome | null;
  ready: number[];
}
