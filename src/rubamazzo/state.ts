export type Phase = 'play' | 'taken' | 'over';

export interface Player {
  hand: number[];
  won: number[];
}

export interface Take {
  readonly seat: number;
  readonly cards: readonly number[];
  readonly from: number | null;
}

export interface Outcome {
  readonly winners: readonly number[];
}

export interface Game {
  players: Player[];
  readonly quick: boolean;
  dealer: number;
  turn: number;
  phase: Phase;
  stock: number[];
  lying: number[];
  take: Take | null;
  last: number | null;
  outcome: Outcome | null;
  ready: number[];
}
