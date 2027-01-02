import type { Sentence } from '../review/situation.ts';

const PLACES = { discards: 'Tra gli scarti', well: 'Nel pozzo' } as const;

export function scattered(phase: string, pile: number, place: keyof typeof PLACES): Sentence {
  return phase === 'draw' && pile > 1 ? `${PLACES[place]} ci sono ${String(pile)} carte.` : null;
}
