import type { Play as RaminoPlay } from '../ramino/moves.ts';
import type { Raise } from '../stoppa/moves.ts';

export type Bet = { readonly type: 'pass' | 'stay' } | { readonly type: 'raise'; readonly by: Raise };

export type Play = Bet | RaminoPlay;
