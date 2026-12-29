import type { Thrown } from '../game/trick.ts';

export type Phase = 'speak' | 'offer' | 'play' | 'taken' | 'settled' | 'scored' | 'over';
export type Standing = 'waiting' | 'in' | 'passed' | 'out';

export interface Player {
  hand: number[];
  chips: number;
  tricks: number;
  standing: Standing;
  changed: boolean;
  falls: number;
  readonly before: number;
}

export interface Result {
  readonly changes: readonly number[];
  readonly fallen: readonly number[];
}

export interface Count {
  readonly falls: number;
  readonly change: number;
}

export interface Outcome {
  readonly counts: readonly Count[];
  readonly winners: readonly number[];
}

export interface Game {
  players: Player[];
  readonly quick: boolean;
  readonly round: number;
  readonly deck: readonly number[];
  deal: number;
  dealer: number;
  turn: number;
  phase: Phase;
  stock: number[];
  trump: number;
  pot: number;
  trick: Thrown[];
  gone: number[];
  result: Result | null;
  outcome: Outcome | null;
  ready: number[];
}
