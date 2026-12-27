import type { Draft } from '../game/laid.ts';
import type { Place } from '../geometry.ts';
import type { Meld } from '../game/meld.ts';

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

export interface Game {
  players: Player[];
  readonly quick: boolean;
  readonly seed: string;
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
  readonly ready: readonly number[];
}
