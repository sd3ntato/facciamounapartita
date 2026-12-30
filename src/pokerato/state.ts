import type { Better } from '../game/betting.ts';
import type { Game as Laid } from '../scala40/state.ts';

export type Phase = 'bet' | 'draw' | 'play' | 'scored' | 'over';

export interface Player extends Better {
  readonly before: number;
}

export interface Outcome {
  readonly closer: number | null;
  readonly folded: boolean;
  readonly extra: number;
  readonly changes: readonly number[];
  readonly winners: readonly number[];
}

export interface Game {
  players: Player[];
  readonly quick: boolean;
  readonly round: number;
  readonly dealer: number;
  turn: number;
  phase: Phase;
  laid: Laid;
  outcome: Outcome | null;
  ready: number[];
}
