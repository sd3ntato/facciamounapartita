import type { Size } from './game/room.ts';

export const PING = 'ping';
export const PONG = 'pong';
export const PING_EVERY = 20_000;

export interface Enqueue {
  readonly type: 'queue';
  readonly name: string;
  readonly session: string | null;
  readonly size: Size;
  readonly device: string;
}

export type QueueMessage =
  | { readonly type: 'waiting'; readonly here: number; readonly size: Size }
  | { readonly type: 'matched'; readonly code: string; readonly token: string }
  | { readonly type: 'error'; readonly message: string };
