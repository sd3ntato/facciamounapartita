import type { Player as Holding, Side } from '../tarocchino/state.ts';
import type { Thrown } from '../game/trick.ts';
import type { Contract } from './moves.ts';

export type Phase = 'call' | 'passed' | 'bury' | 'play' | 'taken' | 'scored' | 'over';
export type Said = Contract | 'passo' | 'va bene';

export interface Best {
  readonly seat: number;
  readonly contract: Contract;
}

export interface Player extends Holding {
  said: Said | null;
}

export interface Outcome {
  readonly sides: readonly Side[];
  readonly poste: number;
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
  stock: number[];
  trick: Thrown[];
  catcher: number | null;
  outcome: Outcome | null;
  ready: number[];
}
