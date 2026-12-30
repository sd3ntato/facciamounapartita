import type { Bet } from '../game/betting.ts';
import type { Play as RaminoPlay } from '../ramino/moves.ts';

export type Play = Bet | RaminoPlay;
