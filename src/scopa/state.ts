export type ScopaName = 'scopa' | 'asso-piglia-tutto' | 'scopone-scientifico' | 'cirulla' | 'scopa-a-15';
export type Phase = 'play' | 'called' | 'taken' | 'scored' | 'over';

export interface Player {
  hand: number[];
  won: number[];
  swept: number[];
  bonus: number;
  shown: boolean;
  score: number;
}

export interface Take {
  readonly seat: number;
  readonly cards: readonly number[];
  readonly sweep: number | null;
}

export interface Call {
  readonly seat: number;
  readonly sweeps: number;
}

export interface Count {
  readonly cards: number;
  readonly coins: number;
  readonly settebello: boolean;
  readonly primiera: number | null;
  readonly sweeps: number;
  readonly small: number;
  readonly great: number;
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
  matta: readonly number[];
  call: Call | null;
  take: Take | null;
  last: number | null;
  outcome: Outcome | null;
  ready: number[];
}
