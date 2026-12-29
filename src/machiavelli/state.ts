import { entry } from '../game/errors.ts';
import type { Draft } from '../game/laid.ts';

export type Phase = 'play' | 'scored' | 'over';

export interface Player {
  hand: number[];
  score: number;
}

export interface Outcome {
  readonly closer: number | null;
  readonly penalties: readonly number[];
  readonly winners: readonly number[];
}

export interface Game {
  players: Player[];
  quick: boolean;
  dealer: number;
  turn: number;
  phase: Phase;
  stock: number[];
  settled: Draft[];
  draft: Draft[];
  passes: number;
  outcome: Outcome | null;
  ready: number[];
}

export function playerAt(game: Game, seat: number): Player {
  return entry(game.players, seat, 'player');
}
