import type { Suit } from '../game/french.ts';
import type { Throw } from '../game/trick.ts';

export type Play =
  | Throw
  | { readonly type: 'pass' }
  | { readonly type: 'accept'; readonly suit: Suit };
