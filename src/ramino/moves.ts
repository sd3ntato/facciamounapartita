import type { Play as ScalaPlay } from '../scala40/moves.ts';

export type Play = Exclude<ScalaPlay, { readonly type: 'attach' | 'swap' }>;
