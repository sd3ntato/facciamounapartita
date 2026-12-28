export type Phase = 'bid' | 'sold' | 'market' | 'drawn' | 'over';

export interface Player {
  hand: number[];
  chips: number;
}

export interface Bid {
  readonly seat: number;
  readonly amount: number;
}

export interface Lot {
  readonly cards: readonly number[];
  readonly hidden: boolean;
  readonly seller: number | null;
  best: Bid | null;
  out: number[];
}

export interface Prize {
  readonly card: number;
  readonly seat: number | null;
  readonly chips: number;
}

export interface Outcome {
  readonly winners: readonly number[];
}

export interface Game {
  players: Player[];
  readonly quick: boolean;
  readonly dealer: number;
  turn: number;
  phase: Phase;
  pot: number;
  stock: number[];
  lot: Lot | null;
  lots: number;
  asking: number[];
  readonly draws: readonly number[];
  drawn: number;
  fresh: number[];
  prizes: Prize[];
  outcome: Outcome | null;
  ready: number[];
}
