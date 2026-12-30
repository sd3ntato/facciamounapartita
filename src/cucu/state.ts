export type Phase = 'play' | 'shown' | 'over';
export type Said = 'keeps' | 'swaps' | 'draws' | 'cucu';

export interface Player {
  card: number | null;
  lives: number;
  said: Said | null;
  taken: number | null;
}

export interface Result {
  readonly lowest: readonly number[];
  readonly counts: boolean;
}

export interface Outcome {
  readonly winners: readonly number[];
}

export interface Game {
  players: Player[];
  readonly quick: boolean;
  last: boolean;
  deal: number;
  dealer: number;
  turn: number;
  phase: Phase;
  stock: number[];
  result: Result | null;
  outcome: Outcome | null;
  ready: number[];
}
