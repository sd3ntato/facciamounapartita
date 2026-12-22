import { ACE, card, HIGH_ACE, isPlain, type Plain, positions, type Suit } from '../game/french.ts';

export interface RunMeld {
  readonly kind: 'run';
  readonly suit: Suit;
  readonly start: number;
  readonly cards: readonly number[];
}

export interface SetMeld {
  readonly kind: 'set';
  readonly rank: number;
  readonly cards: readonly number[];
}

export type Meld = RunMeld | SetMeld;

export const SHORTEST_MELD = 3;
export const BURRACO = 7;
const DEUCE = 2;
const MAX_WILDS = 1;

export function isWild(id: number): boolean {
  const held = card(id);
  return held.kind === 'joker' || held.rank === DEUCE;
}

function naturals(ids: readonly number[]): Plain[] {
  return ids.filter(id => !isWild(id)).map(card).filter(isPlain);
}

function makeSet(ids: readonly number[]): SetMeld | null {
  const plains = naturals(ids);
  const [first] = plains;
  if (first === undefined || ids.length - plains.length > MAX_WILDS || plains.some(({ rank }) => rank !== first.rank)) return null;
  const wilds = ids.filter(isWild);
  return { kind: 'set', rank: first.rank, cards: [...ids.filter(id => !wilds.includes(id)), ...wilds] };
}

function runFrom(start: number, ids: readonly number[], suit: Suit): RunMeld | null {
  const placed = new Map<number, number>();
  const wilds: number[] = [];
  const within = (at: number): boolean => at >= start && at < start + ids.length && !placed.has(at);
  for (const id of ids) {
    const held = card(id);
    const slot = isPlain(held) && held.suit === suit ? positions(held.rank).find(within) : undefined;
    if (slot !== undefined) placed.set(slot, id);
    else if (isWild(id)) wilds.push(id);
    else return null;
  }
  if (wilds.length > MAX_WILDS || (placed.has(ACE) && placed.has(HIGH_ACE))) return null;
  const cards = ids.map((_, index) => placed.get(start + index) ?? wilds[0]).filter(id => id !== undefined);
  return { kind: 'run', suit, start, cards };
}

function makeRun(ids: readonly number[]): RunMeld | null {
  const [first] = naturals(ids);
  if (first === undefined) return null;
  const starts = Array.from({ length: Math.max(HIGH_ACE - ids.length + 1, 0) }, (_, index) => ACE + index);
  const runs = starts.map(start => runFrom(start, ids, first.suit)).filter(run => run !== null);
  return runs.find(run => wildOf(run) === null) ?? runs.at(-1) ?? null;
}

export function makeMeld(ids: readonly number[]): Meld | null {
  return ids.length < SHORTEST_MELD ? null : makeSet(ids) ?? makeRun(ids);
}

export function extendMeld(meld: Meld, ids: readonly number[]): Meld | null {
  const cards = [...meld.cards, ...ids];
  return meld.kind === 'set' ? makeSet(cards) : makeRun(cards);
}

export function represented(meld: Meld, index: number): number {
  return meld.kind === 'set' ? meld.rank : meld.start + index;
}

export function wildOf(meld: Meld): number | null {
  const found = meld.cards.find((id, index) => {
    const held = card(id);
    if (held.kind === 'joker') return true;
    return meld.kind === 'set' ? held.rank !== meld.rank : held.suit !== meld.suit || !positions(held.rank).includes(meld.start + index);
  });
  return found ?? null;
}

export function burracoOf(meld: Meld): 'clean' | 'dirty' | null {
  if (meld.cards.length < BURRACO) return null;
  return wildOf(meld) === null ? 'clean' : 'dirty';
}
