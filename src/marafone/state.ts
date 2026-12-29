import type { Suit } from '../game/neapolitan.ts';
import type { Thrown } from '../game/trick.ts';
import type { Outcome, Player } from '../tressette/state.ts';
import type { Word } from './moves.ts';

export type Phase = 'name' | 'play' | 'taken' | 'scored' | 'over';

export interface Asked {
  readonly seat: number;
  readonly suit: Suit;
}

export interface Game {
  players: Player[];
  readonly quick: boolean;
  dealer: number;
  turn: number;
  phase: Phase;
  stock: number[];
  trump: Suit | null;
  namer: number;
  trick: Thrown[];
  word: Word | null;
  asked: Asked | null;
  cricca: number | null;
  outcome: Outcome | null;
  ready: number[];
}
