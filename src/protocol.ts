import type { Meld } from './game/meld.ts';
import type { Outcome, Phase } from './game/state.ts';

export type Move =
  | { readonly type: 'start' }
  | { readonly type: 'draw' }
  | { readonly type: 'take' }
  | { readonly type: 'undo' }
  | { readonly type: 'next' }
  | { readonly type: 'meld'; readonly groups: readonly (readonly number[])[] }
  | { readonly type: 'attach'; readonly meld: number; readonly cards: readonly number[] }
  | { readonly type: 'swap'; readonly meld: number; readonly card: number }
  | { readonly type: 'discard'; readonly card: number };

export type Command = Move | { readonly type: 'join'; readonly name: string; readonly token: string | null };

export interface SeatView {
  readonly name: string;
  readonly online: boolean;
}

export interface PlayerView {
  readonly cards: number;
  readonly score: number;
  readonly opened: boolean;
  readonly out: boolean;
}

export interface TableView {
  readonly phase: Phase;
  readonly turn: number;
  readonly dealer: number;
  readonly players: readonly PlayerView[];
  readonly hand: readonly number[] | null;
  readonly melds: readonly Meld[];
  readonly discard: number | null;
  readonly stock: number;
  readonly taken: number | null;
  readonly openedNow: boolean;
  readonly outcome: Outcome | null;
  readonly winner: number | null;
}

export interface View {
  readonly you: number | null;
  readonly seats: readonly SeatView[];
  readonly table: TableView | null;
}

export type Message =
  | { readonly type: 'seat'; readonly token: string }
  | { readonly type: 'view'; readonly view: View }
  | { readonly type: 'error'; readonly message: string };

export const MAX_MESSAGE = 2048;
