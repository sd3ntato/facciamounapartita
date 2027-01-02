export const COUNTER = '/api/visita';
export const LONGEST_DETAIL = 120;

export const OWN_TABLE = 'own-table';
export const KINDS = ['entered', 'familiar', 'theme', 'machine', 'moved', 'returned', 'seconds', 'depth', 'click', 'opened', 'seeking', 'offered', 'swap', 'found', 'started', 'playing', 'primer', 'hand', 'over', 'elsewhere', 'signed', 'installed', 'deck', 'error'] as const;
export type Kind = (typeof KINDS)[number];

export type Theme = 'light' | 'dark';

export const PRIMERS = ['shown', 'hidden', 'late', 'skipped'] as const;
export type Primer = (typeof PRIMERS)[number];

export const ELSEWHERE = ['shown', 'hidden'] as const;
export type Elsewhere = (typeof ELSEWHERE)[number];

export const DECK_ACTS = ['played', 'chosen', 'wanted', 'won'] as const;
export type DeckAct = (typeof DECK_ACTS)[number];

export const DEVICES = ['telefono', 'tablet', 'computer'] as const;
export type Device = (typeof DEVICES)[number];

export interface Happening {
  readonly view: string;
  readonly page: string;
  readonly device: Device;
  readonly kind: Kind;
  readonly detail: string;
  readonly value: number;
}
