import { ACE, card, HIGH_ACE, isJoker, isPlain, type Plain } from '../game/cards.ts';
import { makeMeld } from '../game/combine.ts';
import type { Meld } from '../game/meld.ts';
import { positions } from '../game/runs.ts';

function subsets(items: readonly number[]): number[][] {
  return items.reduce<number[][]>((all, item) => [...all, ...all.map(chosen => [...chosen, item])], [[]]);
}

function sameRank(first: Plain, rest: readonly Plain[]): number[][] {
  const suits = new Map(rest.filter(held => held.rank === first.rank && held.suit !== first.suit).map(held => [held.suit, held.id]));
  return subsets([...suits.values()]);
}

function sameSuit(first: Plain, at: number, rest: readonly Plain[], joker: number | null): number[][] {
  const held = new Map(rest.filter(other => other.suit === first.suit).flatMap(other => positions(other.rank).map(slot => [slot, other.id])));
  const windows: number[][] = [];
  for (let low = at; low >= ACE; low -= 1) {
    const chosen: number[] = [];
    let free = joker;
    for (let slot = low; slot <= HIGH_ACE; slot += 1) {
      const id = slot === at ? first.id : held.get(slot) ?? free;
      if (id === null) break;
      if (id === free) free = null;
      chosen.push(id);
      if (slot >= at) windows.push(chosen.filter(other => other !== first.id));
    }
  }
  return windows;
}

export function groupsWith(first: Plain, rest: readonly number[]): Meld[] {
  const plains = rest.map(card).filter(isPlain);
  const joker = rest.find(isJoker) ?? null;
  const alike = sameRank(first, plains);
  const sets = joker === null ? alike : [...alike, ...alike.map(ids => [...ids, joker])];
  const runs = positions(first.rank).flatMap(at => sameSuit(first, at, plains, joker));
  return [...sets, ...runs].map(ids => makeMeld([first.id, ...ids])).filter(meld => meld !== null);
}
