import type { Play as BolognesePlay } from './bolognese/moves.ts';
import type { Play as TarocchinoPlay } from './tarocchino/moves.ts';
import type { Play as BelotePlay } from './belote/moves.ts';
import type { Play as TerziglioPlay } from './terziglio/moves.ts';
import type { Play as TelesinaPlay } from './telesina/moves.ts';
import type { Play as ZecchinettaPlay } from './zecchinetta/moves.ts';
import type { Play as TrentunoPlay } from './petrangola/moves.ts';
import type { Play as PeppaPlay } from './peppa/moves.ts';
import type { Play as AsinoPlay } from './asino/moves.ts';
import type { Play as BestiaPlay } from './bestia/moves.ts';
import type { Play as PokeratoPlay } from './pokerato/moves.ts';
import type { Play as DubitoPlay } from './dubito/moves.ts';
import type { Play as CucuPlay } from './cucu/moves.ts';
import type { Play as SevenPlay } from './seven/moves.ts';
import type { Play as BriscolaPlay } from './briscola/moves.ts';
import type { Play as BurracoPlay } from './burraco/moves.ts';
import type { Play as ChiamataPlay } from './chiamata/moves.ts';
import type { Play as CanastaPlay } from './canasta/moves.ts';
import type { Play as MachiavelliPlay } from './machiavelli/moves.ts';
import type { Play as MarafonePlay } from './marafone/moves.ts';
import type { Play as PinnacolaPlay } from './pinnacola/moves.ts';
import type { Level } from './game/level.ts';
import type { Recording } from './game/recording.ts';
import type { Size } from './game/room.ts';
import type { Play as FairPlay } from './fair/moves.ts';
import type { Play as RubamazzoPlay } from './rubamazzo/moves.ts';
import type { Play as ScalaPlay } from './scala40/moves.ts';
import type { Play as ScopaPlay } from './scopa/moves.ts';
import type { Play as StoppaPlay } from './stoppa/moves.ts';
import type { Pointer } from './pointers.ts';
import type { Talk } from './talk.ts';
import type { Ranking } from './ranking.ts';
import type { View } from './views.ts';

export type Lobby =
  | { readonly type: 'bot'; readonly level: Level }
  | { readonly type: 'leave' }
  | { readonly type: 'dismiss'; readonly name: string }
  | { readonly type: 'size'; readonly size: Size }
  | { readonly type: 'quick'; readonly quick: boolean }
  | { readonly type: 'partner'; readonly name: string };

export type Progress = { readonly type: 'start' } | { readonly type: 'next' };

export type Seating =
  | { readonly type: 'join'; readonly name: string; readonly session: string | null }
  | { readonly type: 'resume'; readonly token: string | null; readonly session: string | null };

export type Move<Play> = Lobby | Progress | { readonly type: 'play'; readonly play: Play };

export interface Challenge {
  readonly type: 'daily';
  readonly name: string;
  readonly session: string | null;
}

export interface Signature {
  readonly type: 'sign';
  readonly name: string;
}

export interface Cover {
  readonly type: 'cover';
}

export interface Rewind {
  readonly type: 'rewind';
}

export interface Review {
  readonly type: 'review';
}

export interface Cursor {
  readonly type: 'cursor';
  readonly pointer: Pointer;
}

export interface Speech {
  readonly type: 'talk';
  readonly talk: Talk;
}

export type Command = Lobby | Progress | Seating | Challenge | Signature | Cover | Rewind | Review | Speech | ScalaPlay | BriscolaPlay | ScopaPlay | BurracoPlay | StoppaPlay | ChiamataPlay | RubamazzoPlay | FairPlay | MachiavelliPlay | PinnacolaPlay | CanastaPlay | MarafonePlay | BestiaPlay | PokeratoPlay | DubitoPlay | CucuPlay | PeppaPlay | TrentunoPlay | ZecchinettaPlay | TelesinaPlay | TerziglioPlay | BolognesePlay | BelotePlay | TarocchinoPlay | SevenPlay | AsinoPlay;

export type Inbound<Play> = Move<Play> | Seating | Challenge | Signature | Cover | Rewind | Review | Cursor | Speech;

export type Message<Table> =
  | { readonly type: 'version'; readonly id: string }
  | { readonly type: 'seat'; readonly token: string | null }
  | { readonly type: 'view'; readonly view: View<Table> }
  | { readonly type: 'ranking'; readonly ranking: Ranking }
  | { readonly type: 'recordings'; readonly recordings: readonly Recording<unknown>[] }
  | { readonly type: 'cursor'; readonly seat: number; readonly pointer: Pointer }
  | { readonly type: 'talk'; readonly seat: number; readonly talk: Talk }
  | { readonly type: 'error'; readonly message: string };

export const MAX_MESSAGE = 8192;
export const CLOSED_FOR_ROOM = 4001;

export const SESSION = '/api/session';
export const RENEWAL = `${SESSION}/renew`;
export const SESSION_DAYS = 30;

export interface Grant {
  readonly session: string;
  readonly expires: number;
  readonly name: string | null;
}

export interface Stats {
  readonly played: number;
  readonly won: number;
  readonly closed: number | null;
}
