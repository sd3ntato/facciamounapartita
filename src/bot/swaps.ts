import { isJoker } from '../game/cards.ts';
import { swapJoker } from '../game/combine.ts';
import { bestPlan, type Position } from './plan.ts';
import { without } from './split.ts';

export interface Swap {
  readonly meld: number;
  readonly card: number;
  readonly worth: number;
}

function valued(position: Position, meld: number, card: number): Swap[] {
  const laid = position.melds[meld];
  const swapped = laid === undefined ? null : swapJoker(laid, card);
  if (laid === undefined || swapped === null) return [];
  const plan = bestPlan({
    ...position,
    hand: [...without(position.hand, [card]), ...laid.cards.filter(isJoker)],
    melds: position.melds.map((other, index) => (index === meld ? swapped : other)),
    taken: position.taken === card ? null : position.taken,
  });
  return plan === null ? [] : [{ meld, card, worth: plan.worth }];
}

export function bestSwap(position: Position, cards: readonly number[], reachable: number): Swap | null {
  const found = Array.from({ length: reachable }, (_, meld) => cards.flatMap(card => valued(position, meld, card))).flat();
  return found.reduce<Swap | null>((best, swap) => (best === null || swap.worth > best.worth ? swap : best), null);
}
