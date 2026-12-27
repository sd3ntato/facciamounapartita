import type { Thrown } from '../game/trick.ts';

export type Phase = 'bet' | 'shown' | 'open' | 'run' | 'scored' | 'over';
export type Standing = 'waiting' | 'in' | 'out';
export type Special = 'kings' | 'poor';

export interface Player {
  hand: number[];
  fresh: number[];
  chips: number;
  bet: number;
  standing: Standing;
  small: number;
  big: number;
  readonly before: number;
}

export interface Award {
  readonly seat: number;
  readonly chips: number;
  readonly shown: readonly (readonly number[])[];
}

export interface Count {
  readonly small: number;
  readonly big: number;
  readonly stop: number;
  readonly change: number;
}

export interface Outcome {
  readonly closer: number;
  readonly special: Special | null;
  readonly counts: readonly Count[];
  readonly winners: readonly number[];
}

export interface Game {
  players: Player[];
  readonly quick: boolean;
  readonly round: number;
  dealer: number;
  turn: number;
  phase: Phase;
  stock: number[];
  contest: number;
  award: Award | null;
  run: Thrown[];
  gone: number[];
  outcome: Outcome | null;
  ready: number[];
}
