import type { Raise } from '../game/betting.ts';

export type Play = { readonly type: 'stake'; readonly chips: Raise } | { readonly type: 'more' | 'stay' };
