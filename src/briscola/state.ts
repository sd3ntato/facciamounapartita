export type Phase = 'play' | 'taken' | 'over';

export interface Player {
  hand: number[];
  won: number[];
}

export interface Thrown {
  readonly seat: number;
  readonly card: number;
}

export interface Game {
  players: Player[];
  dealer: number;
  turn: number;
  phase: Phase;
  stock: number[];
  readonly trump: number;
  trick: Thrown[];
  ready: number[];
}
