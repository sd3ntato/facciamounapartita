import { extendMeld, swapJoker } from '../combine.ts';
import { entry } from '../../game/errors.ts';
import type { Meld } from '../../game/meld.ts';

export interface Attachment {
  readonly meld: number;
  readonly card: number;
}

export function attachable(melds: readonly Meld[], id: number): boolean {
  return melds.some(meld => extendMeld(meld, [id]) !== null);
}

export function welcome(melds: readonly Meld[], id: number): boolean {
  return attachable(melds, id) || melds.some(meld => swapJoker(meld, id) !== null);
}

function next(melds: readonly Meld[], cards: readonly number[]): Attachment | null {
  for (const card of cards) {
    const meld = melds.findIndex(laid => extendMeld(laid, [card]) !== null);
    if (meld >= 0) return { meld, card };
  }
  return null;
}

export function attachments(melds: readonly Meld[], cards: readonly number[]): Attachment[] {
  const first = next(melds, cards);
  if (first === null) return [];
  const grown = extendMeld(entry(melds, first.meld, 'meld'), [first.card]);
  if (grown === null) throw new Error('an attachable card does not attach');
  return [first, ...attachments(melds.map((meld, index) => (index === first.meld ? grown : meld)), cards.filter(id => id !== first.card))];
}
