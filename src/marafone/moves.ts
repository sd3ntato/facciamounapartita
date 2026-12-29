import type { Suit } from '../game/neapolitan.ts';
import type { Throw } from '../game/trick.ts';

export const WORDS = ['busso', 'striscio', 'volo'] as const;
export type Word = (typeof WORDS)[number];

export type Play =
  | Throw
  | { readonly type: 'lead'; readonly card: number; readonly word: Word }
  | { readonly type: 'name'; readonly suit: Suit };
