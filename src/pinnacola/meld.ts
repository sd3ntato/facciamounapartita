import { HIGH_ACE, isJoker } from '../game/french.ts';
import { type Meld, type SetMeld, SHORTEST_MELD } from '../game/meld.ts';
import { runsUpTo } from '../scala40/runs.ts';
import { LARGEST, makeSet } from '../scala40/sets.ts';

export const PINNACOLA = 7;
export const JOKERS = 0;

const { makeRun, extendRun } = runsUpTo(HIGH_ACE);

function makeJokers(ids: readonly number[]): SetMeld | null {
  return ids.length >= SHORTEST_MELD && ids.length <= LARGEST && ids.every(isJoker) ? { kind: 'set', rank: JOKERS, cards: [...ids] } : null;
}

export function makeMeld(ids: readonly number[]): Meld | null {
  return makeJokers(ids) ?? makeSet(ids) ?? makeRun(ids);
}

export function extendMeld(meld: Meld, ids: readonly number[]): Meld | null {
  if (meld.kind === 'run') return extendRun(meld, ids);
  const cards = [...meld.cards, ...ids];
  return meld.rank === JOKERS ? makeJokers(cards) : makeSet(cards);
}

export function isPoker(meld: Meld): boolean {
  return meld.kind === 'set' && meld.cards.length === LARGEST && (meld.rank === JOKERS || !meld.cards.some(isJoker));
}

export function pinnacolaOf(meld: Meld): 'clean' | 'dirty' | null {
  if (meld.kind === 'set' || meld.cards.length < PINNACOLA) return null;
  return meld.cards.some(isJoker) ? 'dirty' : 'clean';
}

export function isGrand(meld: Meld): boolean {
  return meld.cards.length === HIGH_ACE && pinnacolaOf(meld) === 'clean';
}
