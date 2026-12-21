import type { Draft, Place } from './game/state.ts';
import type { View } from './views.ts';

export type Lobby = { readonly type: 'bot' } | { readonly type: 'dismiss'; readonly seat: number };

export type Play =
  | { readonly type: 'start' }
  | { readonly type: 'draw' }
  | { readonly type: 'take' }
  | { readonly type: 'undo' }
  | { readonly type: 'next' }
  | { readonly type: 'attach'; readonly meld: number; readonly cards: readonly number[] }
  | { readonly type: 'swap'; readonly meld: number; readonly card: number }
  | { readonly type: 'stage'; readonly groups: readonly Draft[]; readonly live: boolean }
  | { readonly type: 'place'; readonly meld: number; readonly at: Place; readonly live: boolean }
  | { readonly type: 'discard'; readonly card: number };

export type Seating =
  | { readonly type: 'join'; readonly name: string; readonly session: string | null }
  | { readonly type: 'resume'; readonly token: string | null; readonly session: string | null };

export type Move = Lobby | Play;

export type Command = Move | Seating;

export function fleeting(move: Move): boolean {
  return (move.type === 'place' || move.type === 'stage') && move.live;
}

export type Zone = 'table' | 'hand';

export interface Pointer {
  readonly zone: Zone;
  readonly x: number;
  readonly y: number;
  readonly carrying: boolean;
}

export type Inbound = Command | { readonly type: 'cursor'; readonly pointer: Pointer };

export type Message =
  | { readonly type: 'seat'; readonly token: string | null }
  | { readonly type: 'view'; readonly view: View }
  | { readonly type: 'cursor'; readonly seat: number; readonly pointer: Pointer }
  | { readonly type: 'error'; readonly message: string };

export const MAX_MESSAGE = 2048;

export interface Grant {
  readonly session: string;
  readonly expires: number;
  readonly name: string | null;
}

export interface Stats {
  readonly played: number;
  readonly won: number;
  readonly closed: number;
}
