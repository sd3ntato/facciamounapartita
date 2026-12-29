import type { Raise } from '../stoppa/moves.ts';

export type Play =
  | { readonly type: 'pass' }
  | { readonly type: 'raise'; readonly by: Raise }
  | { readonly type: 'offer'; readonly card: number };
