import { NEEDED } from '../../chiamata/calling.ts';
import type { Offer } from '../../chiamata/state.ts';
import { rankName } from '../../game/neapolitan.ts';

const ACE = 1;

export function theRank(rank: number): string {
  return `${rank === ACE ? 'l’' : 'il '}${rankName(rank)}`;
}

export function offerName({ rank, points }: Offer): string {
  return points === NEEDED ? rankName(rank) : `${rankName(rank)}, ${String(points)}`;
}
