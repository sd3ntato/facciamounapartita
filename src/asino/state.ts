import type { AsinoName } from './cards.ts';

export type Phase = 'pairing' | 'play' | 'shown' | 'over';

export interface Player {
  hand: number[];
}

export interface Pull {
  readonly seat: number;
  readonly from: number;
  readonly at: number;
  readonly pair: readonly number[] | null;
}

export interface Outcome {
  readonly winners: readonly number[];
  readonly loser: number;
}

export interface Game {
  readonly name: AsinoName;
  players: Player[];
  readonly quick: boolean;
  readonly dealer: number;
  readonly removed: number | null;
  turn: number;
  phase: Phase;
  pile: number[];
  nudged: number | null;
  pull: Pull | null;
  pulls: number;
  outcome: Outcome | null;
  ready: number[];
}
