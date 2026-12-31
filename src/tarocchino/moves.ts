import type { Throw } from '../game/trick.ts';

export const BURIED = 2;

export type Play = Throw | { readonly type: 'bury'; readonly cards: readonly number[] };
