import type { Raise } from '../stoppa/moves.ts';

export type Play = { readonly type: 'stake'; readonly chips: Raise } | { readonly type: 'more' | 'stay' };
