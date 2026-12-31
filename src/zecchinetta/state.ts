export type Phase = 'stake' | 'turning' | 'settled' | 'over';
export type Fate = 'open' | 'lost' | 'paid';
export type Event = 'dealt' | 'bank' | 'opened' | 'lost' | 'dead' | 'paid';

export interface Player {
  chips: number;
  said: number | null;
}

export interface Lane {
  readonly card: number;
  fate: Fate;
  readonly bets: number[];
}

export interface Result {
  readonly changes: readonly number[];
  readonly passes: boolean;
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
  lanes: Lane[];
  bank: number | null;
  gone: number[];
  event: Event;
  drawn: number;
  before: number[];
  result: Result | null;
  outcome: Outcome | null;
  ready: number[];
}
