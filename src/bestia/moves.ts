import type { Throw } from '../game/trick.ts';

export type Play = Throw | { readonly type: 'enter' | 'pass' | 'change' };
