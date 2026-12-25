import { COUNTER, type Device } from './visiting.ts';

export const PLAYS = `${COUNTER}/partita`;

export const ZONES = ['hand', 'table', 'stock', 'pile', 'pots', 'buttons', 'around'] as const;
export type Zone = (typeof ZONES)[number];

export const COUNTS = ['people', 'bots', 'width', 'height', 'loaded', 'resumed', 'seconds', 'own', 'waiting', 'idle', 'moves', 'dragged', 'picked', 'early', 'several', 'aimed', 'first', 'mine', 'cards', 'stock', 'refused', 'since', 'returned', 'lost', 'helped', 'ruled', 'ended'] as const;
export type Count = (typeof COUNTS)[number];

export const MOST_REASONS = 40;
export const MOST_ATTEMPTS = 12;

export type Totals<Name extends string> = Readonly<Record<Name, number>>;

export interface Play {
  readonly id: string;
  readonly view: string;
  readonly page: string;
  readonly device: Device;
  readonly counts: Totals<Count>;
  readonly taps: Totals<Zone>;
  readonly empty: Totals<Zone>;
  readonly hover: Totals<Zone>;
  readonly last: string;
  readonly refusal: string;
  readonly refusals: Totals<string>;
  readonly attempts: readonly string[];
  readonly score: string;
}
