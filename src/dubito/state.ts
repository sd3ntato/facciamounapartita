export type Phase = 'play' | 'shown' | 'over';

export interface Player {
  hand: number[];
}

export interface Claim {
  readonly seat: number;
  readonly rank: number;
  readonly cards: readonly number[];
}

export interface Doubt {
  readonly seat: number | null;
  readonly honest: boolean;
}

export interface Outcome {
  readonly winners: readonly number[];
}

export interface Game {
  players: Player[];
  readonly quick: boolean;
  readonly dealer: number;
  turn: number;
  rank: number;
  phase: Phase;
  pile: number[];
  claim: Claim | null;
  doubt: Doubt | null;
  outcome: Outcome | null;
  ready: number[];
}
