import type { Place } from '../geometry.ts';

export type Target =
  | { readonly kind: 'table'; readonly at: Place }
  | { readonly kind: 'hand' }
  | { readonly kind: 'pile' }
  | { readonly kind: 'group' | 'meld' | 'joker'; readonly index: number };

export interface Spot {
  readonly element: HTMLElement;
  readonly target: Target;
}
