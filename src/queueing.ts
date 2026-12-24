import type { Size } from './game/room.ts';

export const PING = 'ping';
export const PONG = 'pong';
export const PING_EVERY = 20_000;

export interface Enqueue {
  readonly type: 'queue' | 'seek';
  readonly name: string;
  readonly session: string | null;
  readonly size: Size;
  readonly device: string;
}

export interface Watch {
  readonly type: 'watch';
  readonly session: string | null;
  readonly size: Size;
  readonly device: string;
}

export type QueueOrder = Enqueue | Watch | { readonly type: 'accept' };

export type QueueMessage =
  | { readonly type: 'waiting' }
  | { readonly type: 'offered'; readonly names: readonly string[] }
  | { readonly type: 'awaiting'; readonly names: readonly string[] }
  | { readonly type: 'dropped' }
  | { readonly type: 'around'; readonly here: boolean }
  | { readonly type: 'matched'; readonly code: string; readonly token: string; readonly people: number }
  | { readonly type: 'error'; readonly message: string };
