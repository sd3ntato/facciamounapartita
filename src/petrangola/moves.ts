export const HAND = 3;

export interface Word {
  readonly type: 'keep' | 'switch' | 'knock' | 'rest';
}

export interface Barter {
  readonly type: 'barter';
  readonly cards: readonly number[];
  readonly take: readonly number[];
}

export type Play = Word | Barter;
