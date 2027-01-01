import type { Sentence } from '../review/situation.ts';

export function scattered(phase: string, pile: number): Sentence {
  return phase === 'draw' && pile > 1 ? `Tra gli scarti ci sono ${String(pile)} carte.` : null;
}
