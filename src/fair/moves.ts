import type { Raise } from '../game/betting.ts';

export type Play =
  | { readonly type: 'pass' }
  | { readonly type: 'raise'; readonly by: Raise }
  | { readonly type: 'offer'; readonly card: number };
