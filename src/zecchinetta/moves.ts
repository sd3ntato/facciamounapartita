import type { Raise } from '../game/betting.ts';

export type Play = { readonly type: 'pass' } | { readonly type: 'stake'; readonly card: number; readonly chips: Raise };
