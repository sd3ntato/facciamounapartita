export const COUNTER = '/api/visita';
export const LONGEST_DETAIL = 120;

export const KINDS = ['entered', 'familiar', 'theme', 'moved', 'returned', 'seconds', 'depth', 'click', 'opened', 'seeking', 'offered', 'swap', 'found', 'started', 'hand', 'over', 'signed', 'installed', 'error'] as const;
export type Kind = (typeof KINDS)[number];

export const THEMES = ['light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];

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
