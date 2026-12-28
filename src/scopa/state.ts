export type ScopaName = 'scopa' | 'asso-piglia-tutto' | 'scopone-scientifico';
export type Phase = 'play' | 'taken' | 'scored' | 'over';

export interface Player {
  hand: number[];
  won: number[];
  swept: number[];
  score: number;
}

export interface Take {
  readonly seat: number;
  readonly cards: readonly number[];
  readonly sweep: number | null;
}

export interface Count {
  readonly cards: number;
  readonly coins: number;
  readonly settebello: boolean;
  readonly primiera: number | null;
  readonly sweeps: number;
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
  lying: number[];
  take: Take | null;
  last: number | null;
  outcome: Outcome | null;
  ready: number[];
}
