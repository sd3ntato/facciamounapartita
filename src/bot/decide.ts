import { isJoker } from '../game/cards.ts';
import { swapJoker } from '../game/combine.ts';
import { entry } from '../game/errors.ts';
import type { Meld } from '../game/meld.ts';
import type { Draft } from '../game/state.ts';
import type { Move } from '../protocol.ts';
import type { TableView } from '../views.ts';
import { bestPlan, type Plan, type Position } from './plan.ts';
import { spots } from './spots.ts';
import { without } from './split.ts';

interface Swap {
  readonly meld: number;
  readonly card: number;
  readonly after: Position;
}

function swaps(position: Position, reachable: number): Swap[] {
  return position.melds.slice(0, reachable).flatMap((laid, meld) => position.hand.flatMap((card): Swap[] => {
    const swapped = swapJoker(laid, card);
    if (swapped === null) return [];
    const hand = [...without(position.hand, [card]), ...laid.cards.filter(isJoker)];
    return [{ meld, card, after: { ...position, hand, melds: position.melds.map((other, index) => (index === meld ? swapped : other)), taken: position.taken === card ? null : position.taken } }];
  }));
}

function planFor(position: Position): Plan {
  const plan = bestPlan(position);
  if (plan === null) throw new Error('the bot has no legal way to end its turn');
  return plan;
}

function staged(draft: readonly Draft[], groups: readonly Meld[]): boolean {
  return draft.map(group => group.cards.join()).join(';') === groups.map(meld => meld.cards.join()).join(';');
}

function playing(table: TableView, position: Position): Move {
  const plan = planFor(position);
  if (!staged(table.draft, plan.groups)) {
    const places = spots(table.places, plan.groups.length);
    return { type: 'stage', groups: plan.groups.map((meld, key) => ({ key, cards: meld.cards, at: entry(places, key, 'place') })), live: false };
  }
  if (position.opened || plan.groups.length > 0) {
    const laid = { ...position, hand: without(position.hand, plan.groups.flatMap(meld => meld.cards)), melds: [...position.melds, ...plan.groups], opened: true };
    const { worth } = planFor(laid);
    const better = swaps(laid, table.melds.length).find(swap => (bestPlan(swap.after)?.worth ?? -Infinity) > worth);
    if (better !== undefined) return { type: 'swap', meld: better.meld, card: better.card };
  }
  const [first] = plan.attached;
  return first === undefined ? { type: 'discard', card: plan.discard } : { type: 'attach', meld: first.meld, cards: [first.card] };
}

export function decide(table: TableView, seat: number): Move {
  if (table.hand === null) throw new Error('a bot cannot play without its hand');
  const position: Position = { hand: table.hand, melds: table.melds, opened: entry(table.players, seat, 'player').opened, taken: table.taken, top: table.discard };
  if (table.phase === 'play') return playing(table, position);
  const wanted = table.discard !== null && bestPlan({ ...position, hand: [...table.hand, table.discard], taken: table.discard, top: null }) !== null;
  return { type: wanted ? 'take' : 'draw' };
}
