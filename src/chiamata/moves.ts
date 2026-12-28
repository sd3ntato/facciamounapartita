import type { Suit } from '../game/neapolitan.ts';
import type { Throw } from '../game/trick.ts';

export const RAISES = [1, 5, 10] as const;
export type Raise = (typeof RAISES)[number];

export type Play =
  | Throw
  | { readonly type: 'pass' }
  | { readonly type: 'call'; readonly rank: number }
  | { readonly type: 'raise'; readonly by: Raise }
  | { readonly type: 'name'; readonly suit: Suit };
