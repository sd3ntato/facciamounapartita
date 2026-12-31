import type { Suit } from '../game/french.ts';
import type { Thrown } from '../game/trick.ts';
import type { Meld } from './melds.ts';

export type Phase = 'accept' | 'passed' | 'play' | 'taken' | 'scored' | 'over';

export interface Player {
  hand: number[];
  won: number[];
  score: number;
}

export interface Declared extends Meld {
  readonly seat: number;
}

export interface Side {
  readonly cards: number;
  readonly melds: number;
  readonly belote: number;
  readonly gain: number;
}

export interface Outcome {
  readonly sides: readonly Side[];
  readonly made: boolean;
  readonly swept: boolean;
  readonly winners: readonly number[];
}

export interface Game {
  players: Player[];
  readonly quick: boolean;
  readonly dealer: number;
  turn: number;
  phase: Phase;
  passes: number;
  stock: number[];
  readonly turned: number;
  trump: Suit | null;
  bidder: number | null;
  trick: Thrown[];
  declared: Declared[];
  belote: number | null;
  outcome: Outcome | null;
  ready: number[];
}
