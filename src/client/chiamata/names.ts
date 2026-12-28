import { NEEDED } from '../../chiamata/calling.ts';
import type { Offer } from '../../chiamata/state.ts';
import { card, suitName } from '../../game/neapolitan.ts';

const RANKS = new Map([[1, 'asso'], [2, 'due'], [3, 'tre'], [4, 'quattro'], [5, 'cinque'], [6, 'sei'], [7, 'sette'], [8, 'fante'], [9, 'cavallo'], [10, 're']]);

export function rankName(rank: number): string {
  const name = RANKS.get(rank);
  if (name === undefined) throw new Error(`rank ${String(rank)} has no name`);
  return name;
}

export function numbered(rank: number): boolean {
  return rank > 1 && rank < 8;
}

export function theRank(rank: number): string {
  return `${rank === 1 ? 'l’' : 'il '}${rankName(rank)}`;
}

export function cardName(id: number): string {
  const { rank, suit } = card(id);
  return `${rankName(rank)} di ${suitName(suit)}`;
}

export function offerName({ rank, points }: Offer): string {
  return points === NEEDED ? rankName(rank) : `${rankName(rank)}, ${String(points)}`;
}
