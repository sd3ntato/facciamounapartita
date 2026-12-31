import type { AsinoName } from '../../asino/cards.ts';
import { rankOf } from '../../asino/cards.ts';
import { rankName as italian } from '../../game/neapolitan.ts';
import { rankName as french } from '../dubito/names.ts';
import { picture as frenchPicture } from '../french.ts';
import { picture as italianPicture } from '../neapolitan.ts';
import type { Page } from '../page.ts';
import { weight as frenchWeight } from '../scala40/weight.ts';
import { weight as italianWeight } from '../scopa/weight.ts';

export function pairName(game: AsinoName, card: number): string {
  const rank = rankOf(game, card);
  return game === 'asino' ? italian(rank) : french(rank, 1);
}

export const FACES: Readonly<Record<AsinoName, Pick<Page, 'picture' | 'weight'>>> = {
  asino: { picture: italianPicture, weight: italianWeight },
  'uomo-nero': { picture: frenchPicture, weight: frenchWeight },
};

export const LOSER: Readonly<Record<AsinoName, readonly [string, string]>> = {
  asino: ['sei l’asino!', 'è l’asino'],
  'uomo-nero': ['ti è rimasto l’uomo nero!', 'resta con l’uomo nero'],
};
