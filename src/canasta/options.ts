import { isWild } from '../game/french.ts';
import type { SetMeld } from '../game/meld.ts';
import { extendMeld, makeMeld, rankOf, THREE, wildsIn } from './meld.ts';
import { closable, stuck } from './play.ts';

export interface Position {
  readonly seats: number;
  readonly melds: readonly SetMeld[];
  readonly hand: readonly number[];
}

export interface Option {
  readonly meld: number | null;
  readonly cards: readonly number[];
  readonly after: Position;
}

const FEWEST_ALIKE = 2;
const MOST_WILDS = 3;

function reached(position: Position, meld: number | null, cards: readonly number[], melds: readonly SetMeld[]): Option[] {
  const hand = position.hand.filter(id => !cards.includes(id));
  const blocked = stuck(hand, melds, position.seats) !== null || (melds.some(({ rank }) => rank === THREE) && (hand.length > 1 || !closable(melds, position.seats)));
  return blocked ? [] : [{ meld, cards, after: { ...position, melds, hand } }];
}

function attached(position: Position): Option[] {
  const [wild] = wildsIn(position.hand);
  const singles = [...position.hand.filter(id => !isWild(id)), ...wild === undefined ? [] : [wild]];
  return position.melds.flatMap((meld, index) => singles.flatMap((id): Option[] => {
    const grown = extendMeld(meld, [id]);
    return grown === null ? [] : reached(position, index, [id], position.melds.map((other, at) => (at === index ? grown : other)));
  }));
}

export function alike(hand: readonly number[]): number[][] {
  const ranks = new Map<number, number[]>();
  for (const id of hand) {
    const rank = rankOf(id);
    if (rank !== null) ranks.set(rank, [...ranks.get(rank) ?? [], id]);
  }
  return [...ranks.values()].filter(ids => ids.length >= FEWEST_ALIKE);
}

function laid(position: Position): Option[] {
  const wilds = wildsIn(position.hand);
  return alike(position.hand).flatMap(ids => Array.from({ length: MOST_WILDS + 1 }, (_, count) => wilds.slice(0, count)).flatMap((spare, count): Option[] => {
    const cards = [...ids, ...spare];
    const meld = spare.length === count ? makeMeld(cards) : null;
    return meld === null || position.melds.some(({ rank }) => rank === meld.rank) ? [] : reached(position, null, cards, [...position.melds, meld]);
  }));
}

export function optionsOf(position: Position): Option[] {
  return [...attached(position), ...laid(position)];
}
