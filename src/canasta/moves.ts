import type { Draft, Laying } from '../game/laid.ts';

export type Play =
  | { readonly type: 'draw' }
  | { readonly type: 'take' }
  | Laying
  | { readonly type: 'lay'; readonly groups: readonly Draft[] }
  | { readonly type: 'attach'; readonly meld: number; readonly cards: readonly number[] }
  | { readonly type: 'discard'; readonly card: number };
