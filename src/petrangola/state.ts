import type { Lost } from '../game/alive.ts';

export type Phase = 'peek' | 'play' | 'shown' | 'over';
export type Said = 'knocks' | 'swaps' | 'rests' | 'keeps' | 'switches';

export interface Player {
  hand: number[];
  lives: number;
  said: Said | null;
}

export interface Bartered {
  readonly seat: number;
  readonly cards: readonly number[];
  readonly take: readonly number[];
}

export interface Result extends Lost {
  readonly aces: readonly number[];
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
  plays: number;
  phase: Phase;
  monte: number[];
  knocker: number | null;
  barter: Bartered | null;
  stock: number[];
  result: Result | null;
  outcome: Outcome | null;
  ready: number[];
}
