import { isJoker } from '../game/french.ts';
import type { Meld } from '../game/meld.ts';
import { outs, unseen } from '../scala40/bot/outs.ts';
import { type Split, splitter, without } from '../scala40/bot/split.ts';
import { penalty } from '../scala40/points.ts';

export interface Plan {
  readonly groups: readonly Meld[];
  readonly discard: number;
  readonly worth: number;
}

const MELDED = 10;
const OUT = 1;
const WEIGHT = 0.1;
const JOKER_KEPT = 500;

function jokersLast(hand: readonly number[]): number[] {
  return [...hand].sort((a, b) => Number(isJoker(a)) - Number(isJoker(b)) || a - b);
}

function counting(): (hand: readonly number[]) => Split {
  return splitter({ together: ({ cards }) => cards.length, alone: () => 0 });
}

export function melded(hand: readonly number[]): number {
  return counting()(jokersLast(hand)).worth;
}

export function bestPlan(held: readonly number[], taken: number | null, seen: readonly number[]): Plan {
  const hand = jokersLast(held);
  const split = counting();
  const left = unseen([...hand, ...seen]);
  const plans = hand.filter(id => id !== taken).map((discard): Plan => {
    const kept = without(hand, [discard]);
    const { groups, worth } = split(kept);
    if (worth === kept.length) return { groups, discard, worth: Infinity };
    const rest = without(kept, groups.flatMap(({ cards }) => cards));
    return { groups: [], discard, worth: MELDED * worth + OUT * outs(rest, left) - WEIGHT * penalty(rest) - (isJoker(discard) ? JOKER_KEPT : 0) };
  });
  return plans.reduce((best, plan) => (plan.worth > best.worth ? plan : best));
}
