import { card, suitName } from '../game/neapolitan.ts';
import type { Picture } from './page.ts';

const SUIT_FILES = ['D', 'C', 'S', 'B'] as const;
const RANK_NAMES = new Map([[1, 'asso'], [8, 'fante'], [9, 'cavallo'], [10, 're']]);

export function picture(id: number): Picture {
  const { suit, rank } = card(id);
  return { src: `napoletane/${SUIT_FILES[suit]}${String(rank)}.webp`, alt: `${RANK_NAMES.get(rank) ?? String(rank)} di ${suitName(suit)}` };
}
