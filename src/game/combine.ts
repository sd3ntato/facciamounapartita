import { card, isPlain } from './cards.ts';
import type { Meld } from './meld.ts';
import { extendRun, makeRun, positions } from './runs.ts';
import { makeSet } from './sets.ts';

export function makeMeld(ids: readonly number[]): Meld | null {
  return makeSet(ids) ?? makeRun(ids);
}

export function extendMeld(meld: Meld, ids: readonly number[]): Meld | null {
  return meld.kind === 'set' ? makeSet([...meld.cards, ...ids]) : extendRun(meld, ids);
}

function replaces(meld: Meld, index: number, id: number): boolean {
  const held = card(id);
  if (!isPlain(held)) return false;
  if (meld.kind === 'run') return held.suit === meld.suit && positions(held.rank).includes(meld.start + index);
  const suits = meld.cards.map(card).filter(isPlain).map(plain => plain.suit);
  return held.rank === meld.rank && !suits.includes(held.suit);
}

export function swapJoker(meld: Meld, id: number): Meld | null {
  const index = meld.cards.findIndex(held => card(held).kind === 'joker');
  if (index < 0 || !replaces(meld, index, id)) return null;
  return { ...meld, cards: meld.cards.map((held, at) => (at === index ? id : held)) };
}
