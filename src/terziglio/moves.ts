import type { Throw } from '../game/trick.ts';

export const CONTRACTS = ['chiamo', 'solo', 'solissimo'] as const;
export type Contract = (typeof CONTRACTS)[number];

export type Play =
  | Throw
  | { readonly type: 'pass' }
  | { readonly type: 'bid'; readonly contract: Contract }
  | { readonly type: 'ask'; readonly card: number }
  | { readonly type: 'repay'; readonly card: number }
  | { readonly type: 'bury'; readonly cards: readonly number[] };
