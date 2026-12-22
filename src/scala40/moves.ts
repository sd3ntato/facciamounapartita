import type { Place } from '../geometry.ts';
import type { Draft } from './state.ts';

export type Play =
  | { readonly type: 'draw' }
  | { readonly type: 'take' }
  | { readonly type: 'undo' }
  | { readonly type: 'attach'; readonly meld: number; readonly cards: readonly number[] }
  | { readonly type: 'swap'; readonly meld: number; readonly card: number }
  | { readonly type: 'stage'; readonly groups: readonly Draft[]; readonly live: boolean }
  | { readonly type: 'place'; readonly meld: number; readonly at: Place; readonly live: boolean }
  | { readonly type: 'discard'; readonly card: number };

export function fleeting(move: Play): boolean {
  return (move.type === 'place' || move.type === 'stage') && move.live;
}
