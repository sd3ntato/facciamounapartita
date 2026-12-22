import type { Laying } from '../game/laid.ts';

export type Play =
  | { readonly type: 'draw' }
  | { readonly type: 'take' }
  | { readonly type: 'undo' }
  | { readonly type: 'attach'; readonly meld: number; readonly cards: readonly number[] }
  | { readonly type: 'swap'; readonly meld: number; readonly card: number }
  | Laying
  | { readonly type: 'discard'; readonly card: number };
