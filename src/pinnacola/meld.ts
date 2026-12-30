import { isJoker } from '../game/french.ts';
import { type Meld, type SetMeld, SHORTEST_MELD } from '../game/meld.ts';
import { LARGEST, makeSet } from '../scala40/sets.ts';
import { takenFromRivals, type Variant } from './variant.ts';

export const JOKERS = 0;

function makeJokers(ids: readonly number[]): SetMeld | null {
  return ids.length >= SHORTEST_MELD && ids.length <= LARGEST && ids.every(isJoker) ? { kind: 'set', rank: JOKERS, cards: [...ids] } : null;
}

export function makeMeld({ jokerSets, runs }: Variant, ids: readonly number[]): Meld | null {
  return (jokerSets ? makeJokers(ids) : null) ?? makeSet(ids) ?? runs.makeRun(ids);
}

export function extendMeld({ runs }: Variant, meld: Meld, ids: readonly number[]): Meld | null {
  if (meld.kind === 'run') return runs.extendRun(meld, ids);
  const cards = [...meld.cards, ...ids];
  return meld.rank === JOKERS ? makeJokers(cards) : makeSet(cards);
}

function sameSpot(one: Meld, other: Meld): boolean {
  if (one.kind === 'set' || other.kind === 'set') return one.kind === other.kind;
  return one.suit === other.suit && one.start === other.start;
}

export function swapJoker(variant: Variant, meld: Meld, id: number, own: boolean): Meld | null {
  const joker = meld.cards.find(isJoker);
  if (joker === undefined || isJoker(id) || !(own || takenFromRivals(joker))) return null;
  const freed = makeMeld(variant, meld.cards.map(held => (held === joker ? id : held)));
  return freed !== null && sameSpot(meld, freed) ? freed : null;
}

export function isPoker(meld: Meld): boolean {
  return meld.kind === 'set' && meld.cards.length === LARGEST && (meld.rank === JOKERS || !meld.cards.some(isJoker));
}

export function longRunOf({ row }: Variant, meld: Meld): 'clean' | 'dirty' | null {
  if (meld.kind === 'set' || meld.cards.length < row) return null;
  return meld.cards.some(isJoker) ? 'dirty' : 'clean';
}

export function isGrand(variant: Variant, meld: Meld): boolean {
  return meld.cards.length === variant.longest && longRunOf(variant, meld) === 'clean';
}
