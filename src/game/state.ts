import type { Meld } from './meld.ts';

export type Phase = 'draw' | 'play' | 'scored' | 'over';

export interface Player {
  hand: number[];
  opened: boolean;
  score: number;
  out: boolean;
}

export interface Outcome {
  readonly closer: number | null;
  readonly penalties: readonly number[];
}

export interface Taken {
  readonly card: number;
  readonly before: Game;
}

export const REACH = (Math.SQRT2 - 1) / 2;

export interface Place {
  readonly x: number;
  readonly y: number;
}

export interface Draft {
  readonly key: number;
  readonly cards: readonly number[];
  readonly at: Place;
}

export interface Game {
  players: Player[];
  dealer: number;
  turn: number;
  phase: Phase;
  stock: number[];
  discard: number[];
  melds: Meld[];
  places: Record<string, Place>;
  draft: Draft[];
  taken: Taken | null;
  outcome: Outcome | null;
}
