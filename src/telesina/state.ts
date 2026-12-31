import type { Better } from '../game/betting.ts';

export type Phase = 'bet' | 'gather' | 'shown' | 'scored' | 'over';

export interface Player extends Better {
  hand: number[];
  readonly before: number;
}

export interface Award {
  readonly seat: number;
  readonly chips: number;
  readonly compared: boolean;
}

export interface Outcome {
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
  stock: number[];
  pot: number;
  award: Award | null;
  outcome: Outcome | null;
  ready: number[];
}
