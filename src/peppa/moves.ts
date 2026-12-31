import type { Throw } from '../game/trick.ts';

export const GIVEN = 3;

export interface Give {
  readonly type: 'give';
  readonly cards: readonly number[];
}

export type Play = Throw | Give;
