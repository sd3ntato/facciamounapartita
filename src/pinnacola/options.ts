import { card, isJoker, isPlain, SUITS } from '../game/french.ts';
import type { Meld } from '../game/meld.ts';
import { rowsIn } from '../game/rows.ts';
import { sideOf } from '../game/sides.ts';
import { extendMeld, makeMeld, swapJoker } from './meld.ts';
import type { Play } from './moves.ts';
import { stuck } from './play.ts';
import type { Variant } from './variant.ts';

export interface Position {
  readonly seat: number;
  readonly melds: readonly Meld[];
  readonly owners: readonly number[];
  readonly hand: readonly number[];
  readonly must: readonly number[];
}

type Act = Extract<Play, { readonly type: 'attach' | 'swap' }> | { readonly type: 'lay'; readonly cards: readonly number[] };

export interface Option {
  readonly act: Act;
  readonly after: Position;
}

const FEWEST_ALIKE = 2;

export function ownMelds({ seat, melds, owners }: Position): Meld[] {
  return melds.filter((_, index) => owners[index] === sideOf(seat));
}

function changed(position: Position, index: number, meld: Meld, hand: readonly number[], must: readonly number[]): Position {
  return { ...position, melds: position.melds.map((other, at) => (at === index ? meld : other)), hand, must };
}

function reached(variant: Variant, act: Act, after: Position): Option[] {
  return stuck(variant, after.hand, ownMelds(after)) === null ? [{ act, after }] : [];
}

function attached(variant: Variant, position: Position): Option[] {
  const { hand, must, seat, melds, owners } = position;
  return melds.flatMap((meld, index) => (owners[index] === sideOf(seat) ? hand : []).flatMap((id): Option[] => {
    const grown = extendMeld(variant, meld, [id]);
    const without = (ids: readonly number[]): number[] => ids.filter(other => other !== id);
    return grown === null ? [] : reached(variant, { type: 'attach', meld: index, cards: [id] }, changed(position, index, grown, without(hand), without(must)));
  }));
}

function swapped(variant: Variant, position: Position): Option[] {
  const { hand, must, seat, melds, owners } = position;
  return melds.flatMap((meld, index) => {
    const joker = meld.cards.find(isJoker);
    return joker === undefined ? [] : hand.flatMap((id): Option[] => {
      const freed = swapJoker(variant, meld, id, owners[index] === sideOf(seat));
      if (freed === null) return [];
      const after = changed(position, index, freed, [...hand.filter(other => other !== id), joker], [...must.filter(other => other !== id), joker]);
      return withoutSwaps(variant, after).some(({ after: { must: left } }) => !left.includes(joker)) ? [{ act: { type: 'swap', meld: index, card: id }, after }] : [];
    });
  });
}

function alike(hand: readonly number[], joker: number | null): number[][] {
  const ranks = new Map<number, number[]>();
  const known = new Set<string>();
  for (const id of hand) {
    const held = card(id);
    if (!isPlain(held) || known.has(`${String(held.rank)} ${String(held.suit)}`)) continue;
    known.add(`${String(held.rank)} ${String(held.suit)}`);
    ranks.set(held.rank, [...ranks.get(held.rank) ?? [], id]);
  }
  return [...ranks.values()].filter(ids => ids.length >= FEWEST_ALIKE).flatMap(ids => (joker === null ? [ids] : [ids, [...ids, joker]]));
}

function laid(variant: Variant, position: Position): Option[] {
  const { hand, must, seat, melds, owners } = position;
  const first = [...must, ...hand];
  const joker = first.find(isJoker) ?? null;
  const groups = [...alike(first, joker), hand.filter(isJoker), ...SUITS.flatMap(suit => rowsIn(first, suit, joker, variant.low))];
  return groups.flatMap((cards): Option[] => {
    const meld = makeMeld(variant, cards);
    if (meld === null) return [];
    const without = (ids: readonly number[]): number[] => ids.filter(id => !cards.includes(id));
    return reached(variant, { type: 'lay', cards }, { ...position, melds: [...melds, meld], owners: [...owners, sideOf(seat)], hand: without(hand), must: without(must) });
  });
}

function withoutSwaps(variant: Variant, position: Position): Option[] {
  return [...attached(variant, position), ...laid(variant, position)];
}

export function optionsOf(variant: Variant, position: Position): Option[] {
  return [...withoutSwaps(variant, position), ...swapped(variant, position)];
}
