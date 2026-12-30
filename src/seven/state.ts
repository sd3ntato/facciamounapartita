export type Phase = 'stake' | 'draw' | 'bank' | 'settled' | 'scored' | 'over';
export type Standing = 'waiting' | 'in' | 'bust' | 'absent';

export interface Player {
  hand: number[];
  chips: number;
  stake: number;
  standing: Standing;
  royals: number;
  readonly before: number;
}

export interface Result {
  readonly changes: readonly number[];
  readonly heir: number | null;
}

export interface Count {
  readonly royals: number;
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
  readonly seed: string;
  last: boolean;
  deal: number;
  dealer: number;
  turn: number;
  phase: Phase;
  stock: number[];
  gone: number[];
  result: Result | null;
  outcome: Outcome | null;
  ready: number[];
}
