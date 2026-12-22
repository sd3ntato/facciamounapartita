import { card, isJoker, isPlain, positions } from '../game/french.ts';
import type { Meld } from '../game/meld.ts';
import { extendRun, LONGEST, makeRun } from './runs.ts';
import { LARGEST, makeSet } from './sets.ts';

export function makeMeld(ids: readonly number[]): Meld | null {
  return makeSet(ids) ?? makeRun(ids);
}

export function extendMeld(meld: Meld, ids: readonly number[]): Meld | null {
  return meld.kind === 'set' ? makeSet([...meld.cards, ...ids]) : extendRun(meld, ids);
}

export function complete(meld: Meld): boolean {
  return meld.cards.length === (meld.kind === 'set' ? LARGEST : LONGEST);
}

function replaces(meld: Meld, index: number, id: number): boolean {
  const held = card(id);
  if (!isPlain(held)) return false;
  if (meld.kind === 'run') return held.suit === meld.suit && positions(held.rank).includes(meld.start + index);
  const suits = meld.cards.map(card).filter(isPlain).map(plain => plain.suit);
  return held.rank === meld.rank && !suits.includes(held.suit);
}

export function swapJoker(meld: Meld, id: number): Meld | null {
  const index = meld.cards.findIndex(isJoker);
  if (index < 0 || !replaces(meld, index, id)) return null;
  return { ...meld, cards: meld.cards.map((held, at) => (at === index ? id : held)) };
}
