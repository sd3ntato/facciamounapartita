import { isJoker } from '../../game/french.ts';
import type { Meld } from '../../game/meld.ts';
import { meldPoints } from '../meld.ts';
import { OPENING } from '../play.ts';
import { penalty } from '../points.ts';
import { attachable, type Attachment, attachments, welcome } from './attaching.ts';
import { outs, unseen } from './outs.ts';
import { splitter, without } from './split.ts';

export interface Position {
  readonly hand: readonly number[];
  readonly melds: readonly Meld[];
  readonly opened: boolean;
  readonly taken: number | null;
  readonly top: number | null;
}

export interface Plan {
  readonly groups: readonly Meld[];
  readonly attached: readonly Attachment[];
  readonly discard: number;
  readonly worth: number;
}

const MUST = 1000;
const OPENED = 1000;
const JOKER_KEPT = 500;
const PROGRESS = 3;
const OUT = 0.5;
const WEIGHT = 0.3;
const GIFT = 5;

export function bestPlan(position: Position): Plan | null {
  const { melds, opened, taken, top } = position;
  const pressing = (a: number, b: number): number => Number(b === taken) - Number(a === taken);
  const hand = [...position.hand].sort((a, b) => Number(isJoker(a)) - Number(isJoker(b)) || pressing(a, b) || a - b);
  const must = (ids: readonly number[]): number => (taken !== null && ids.includes(taken) ? MUST : 0);
  const split = splitter(opened
    ? { together: meld => penalty(meld.cards) + must(meld.cards), alone: id => (attachable(melds, id) ? penalty([id]) + must([id]) : 0) }
    : { together: meld => meldPoints(meld) + must(meld.cards), alone: () => 0 });
  const left = unseen([...hand, ...melds.flatMap(meld => meld.cards), ...top === null ? [] : [top]]);
  const planned = (discard: number): Plan | null => {
    const kept = without(hand, [discard]);
    const found = split(kept).groups;
    const points = found.reduce((total, meld) => total + meldPoints(meld), 0);
    const opens = opened || points >= OPENING;
    const groups = opens ? found : [];
    const loose = without(kept, groups.flatMap(meld => meld.cards));
    const attached = opens ? attachments(melds, [...loose].sort(pressing)) : [];
    const rest = without(loose, attached.map(one => one.card));
    if (taken !== null && [...rest, discard].includes(taken)) return null;
    if (opens && rest.length === 0) return { groups, attached, discard, worth: Infinity };
    const gift = welcome([...melds, ...groups], discard) ? GIFT : 0;
    const progress = opens ? OPENED - penalty(rest) : PROGRESS * points - WEIGHT * penalty(rest);
    return { groups, attached, discard, worth: progress + OUT * outs(rest, left) - gift - (isJoker(discard) ? JOKER_KEPT : 0) };
  };
  return hand.map(planned).reduce((best, plan) => (best === null || (plan !== null && plan.worth > best.worth) ? plan : best), null);
}
