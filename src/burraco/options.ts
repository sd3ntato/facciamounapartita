import { ACE, card, isPlain, isWild, SUITS } from '../game/french.ts';
import type { Meld } from '../game/meld.ts';
import { rowsIn } from '../game/rows.ts';
import { extendMeld, makeMeld } from './meld.ts';
import { stuck } from './play.ts';

export interface Position {
  readonly melds: readonly Meld[];
  readonly hand: readonly number[];
  readonly pot: boolean;
  readonly barred: number | null;
}

export interface Option {
  readonly meld: number | null;
  readonly cards: readonly number[];
  readonly after: Position;
}

const FEWEST_ALIKE = 2;

function next(position: Position, melds: readonly Meld[], cards: readonly number[]): Position | null {
  const after = { ...position, melds, hand: position.hand.filter(id => !cards.includes(id)) };
  return stuck(after.hand, after, after.barred) === null ? after : null;
}

function attached(position: Position): Option[] {
  return position.melds.flatMap((meld, index) => position.hand.flatMap((id): Option[] => {
    const grown = extendMeld(meld, [id]);
    const after = grown === null ? null : next(position, position.melds.map((other, at) => (at === index ? grown : other)), [id]);
    return after === null ? [] : [{ meld: index, cards: [id], after }];
  }));
}

function alike(naturals: readonly number[], wild: number | null): number[][] {
  const ranks = new Map<number, number[]>();
  for (const id of naturals) {
    const held = card(id);
    if (isPlain(held)) ranks.set(held.rank, [...ranks.get(held.rank) ?? [], id]);
  }
  return [...ranks.values()].filter(ids => ids.length >= FEWEST_ALIKE).flatMap(ids => (wild === null ? [ids] : [ids, [...ids, wild]]));
}

function laid(position: Position): Option[] {
  const { hand, melds } = position;
  const wilds = hand.filter(isWild).sort((a, b) => a - b);
  const wild = wilds[0] ?? null;
  const groups = [...alike(hand.filter(id => !isWild(id)), wild), ...SUITS.flatMap(suit => rowsIn(hand, suit, wild, ACE))];
  return groups.flatMap((cards): Option[] => {
    const meld = makeMeld(cards);
    if (meld === null || (meld.kind === 'set' && melds.some(other => other.kind === 'set' && other.rank === meld.rank))) return [];
    const after = next(position, [...melds, meld], cards);
    return after === null ? [] : [{ meld: null, cards, after }];
  });
}

export function optionsOf(position: Position): Option[] {
  return [...attached(position), ...laid(position)];
}
