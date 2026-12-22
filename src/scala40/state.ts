import type { Place } from '../geometry.ts';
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
  places: Place[];
  draft: Draft[];
  taken: Taken | null;
  outcome: Outcome | null;
}
