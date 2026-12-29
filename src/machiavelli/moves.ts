import type { Draft } from '../game/laid.ts';

export type Play =
  | { readonly type: 'stage'; readonly groups: readonly Draft[]; readonly live: boolean }
  | { readonly type: 'draw' }
  | { readonly type: 'done' };
