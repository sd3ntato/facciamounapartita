import type { Laying } from '../game/laid.ts';
import type { Place } from '../geometry.ts';

export type Play =
  | { readonly type: 'draw' }
  | { readonly type: 'take' }
  | Laying
  | { readonly type: 'lay'; readonly cards: readonly number[]; readonly at: Place }
  | { readonly type: 'attach'; readonly meld: number; readonly cards: readonly number[] }
  | { readonly type: 'discard'; readonly card: number };
