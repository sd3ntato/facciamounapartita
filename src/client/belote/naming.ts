import type { Meld } from '../../belote/melds.ts';
import { entry } from '../../game/errors.ts';
import { plain, suitName } from '../../game/french.ts';
import { rankName } from '../dubito/names.ts';

const RUNS: ReadonlyMap<number, string> = new Map([[20, 'terza'], [50, 'quarta'], [100, 'quinta']]);

export function meldName({ kind, cards, points }: Meld): string {
  const { rank, suit } = plain(entry(cards, cards.length - 1, 'card'));
  return kind === 'four' ? `quattro ${rankName(rank, cards.length)}` : `${RUNS.get(points) ?? 'scala'} di ${suitName(suit)}`;
}
