import type { Bet } from '../game/betting.ts';

export type Play = Bet | { readonly type: 'open'; readonly card: number };
