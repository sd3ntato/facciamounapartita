import type { Meld } from './game/meld.ts';
import type { Size } from './game/room.ts';
import type { Draft, Outcome, Phase, Place } from './game/state.ts';

export interface SeatView {
  readonly name: string;
  readonly online: boolean;
  readonly bot: boolean;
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
  readonly players: readonly PlayerView[];
  readonly hand: readonly number[] | null;
  readonly melds: readonly Meld[];
  readonly places: readonly Place[];
  readonly draft: readonly Draft[];
  readonly discard: number | null;
  readonly beneath: number | null;
  readonly stock: number;
  readonly taken: number | null;
  readonly outcome: Outcome | null;
  readonly winner: number | null;
}

export interface View {
  readonly you: number | null;
  readonly size: Size;
  readonly seats: readonly SeatView[];
  readonly table: TableView | null;
}
