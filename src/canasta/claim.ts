import { isWild } from '../game/french.ts';
import type { Draft } from '../game/laid.ts';
import type { SetMeld } from '../game/meld.ts';
import { extendMeld, makeMeld, rankOf, THREE, wildsIn } from './meld.ts';

export interface Heap {
  readonly top: number | null;
  readonly frozen: boolean;
  readonly melds: readonly SetMeld[];
  readonly hand: readonly number[];
  readonly draft: readonly Pick<Draft, 'cards'>[];
}

export interface Claim {
  readonly cards: readonly number[];
  readonly onto: SetMeld | null;
  readonly made: SetMeld;
}

const PAIR = 2;

export function claimed({ top, frozen, melds, hand, draft }: Heap): Claim | null {
  const rank = top === null ? null : rankOf(top);
  if (top === null || rank === null || rank === THREE) return null;
  const barred = frozen || melds.length === 0;
  const onto = melds.find(meld => meld.rank === rank) ?? null;
  const made = (cards: readonly number[]): SetMeld | null => (onto === null ? makeMeld([...cards, top]) : extendMeld(onto, [...cards, top]));
  const naturals = hand.filter(id => rankOf(id) === rank);
  const staged = draft.find(({ cards }) => cards.some(id => rankOf(id) === rank))?.cards ?? null;
  const [wild] = wildsIn(hand);
  const [natural] = naturals;
  const ways = [
    ...staged === null ? [] : [staged],
    ...barred || onto === null ? [] : [[]],
    ...naturals.length < PAIR ? [] : [naturals.slice(0, PAIR)],
    ...barred || natural === undefined || wild === undefined ? [] : [[natural, wild]],
  ];
  for (const cards of ways) {
    if (barred && cards.filter(id => !isWild(id)).length < PAIR) continue;
    const meld = made(cards);
    if (meld !== null) return { cards, onto, made: meld };
  }
  return null;
}
