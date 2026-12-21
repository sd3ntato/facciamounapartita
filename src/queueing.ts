import type { Size } from './game/room.ts';

export interface Enqueue {
  readonly type: 'queue';
  readonly name: string;
  readonly session: string | null;
  readonly size: Size;
}

export type QueueMessage =
  | { readonly type: 'waiting'; readonly here: number; readonly size: Size }
  | { readonly type: 'matched'; readonly code: string; readonly token: string }
  | { readonly type: 'error'; readonly message: string };
