import type { Throw } from '../game/trick.ts';

export const CONTRACTS = ['asking', 'unaided'] as const;
export type Contract = (typeof CONTRACTS)[number];

export const SPOKEN: Readonly<Record<Contract, string>> = { asking: 'posso?', unaided: 'faccio di mio' };

export type Play =
  | Throw
  | { readonly type: 'pass' | 'allow' }
  | { readonly type: 'bid'; readonly contract: Contract }
  | { readonly type: 'bury'; readonly cards: readonly number[] };
