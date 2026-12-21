import { entry } from '../game/errors.ts';
import type { Meld } from '../game/meld.ts';
import type { Draft } from '../game/state.ts';
import type { Play } from '../protocol.ts';
import type { TableView } from '../views.ts';
import { bestPlan, type Plan, type Position } from './plan.ts';
import { finishes } from './rehearsal.ts';
import { without } from './split.ts';
import { spots } from './spots.ts';
import { bestSwap, type Swap } from './swaps.ts';

function staged(draft: readonly Draft[], groups: readonly Meld[]): boolean {
  return draft.map(group => group.cards.join()).join(';') === groups.map(meld => meld.cards.join()).join(';');
}

function staging(table: TableView, groups: readonly Meld[], watching: readonly number[]): Play {
  const places = spots(table, groups, watching);
  return { type: 'stage', groups: groups.map((meld, key) => ({ key, cards: meld.cards, at: entry(places, key, 'place') })), live: false };
}

function swapping(table: TableView, position: Position, plan: Plan | null): Swap | null {
  const loose = without(position.hand, table.draft.flatMap(group => group.cards));
  if (position.opened) return bestSwap(position, loose, table.melds.length);
  if (plan === null || plan.groups.length === 0) return null;
  return bestSwap({ ...position, hand: loose, melds: [...position.melds, ...plan.groups], opened: true }, loose, table.melds.length);
}

function playing(table: TableView, position: Position, watching: readonly number[]): Play | null {
  const plan = bestPlan(position);
  if (plan !== null && !staged(table.draft, plan.groups)) return staging(table, plan.groups, watching);
  const swap = swapping(table, position, plan);
  if (swap !== null && (plan === null || swap.worth > plan.worth)) return { type: 'swap', meld: swap.meld, card: swap.card };
  if (plan === null) return null;
  const [first] = plan.attached;
  return first === undefined ? { type: 'discard', card: plan.discard } : { type: 'attach', meld: first.meld, cards: [first.card] };
}

function next(table: TableView, seat: number, watching: readonly number[]): Play | null {
  if (table.hand === null) throw new Error('a bot cannot play without its hand');
  return playing(table, { hand: table.hand, melds: table.melds, opened: entry(table.players, seat, 'player').opened, taken: table.taken, top: table.discard }, watching);
}

export function decide(table: TableView, seat: number, watching: readonly number[]): Play {
  if (table.phase === 'draw') return { type: table.discard !== null && finishes(table, seat, next) ? 'take' : 'draw' };
  const move = next(table, seat, watching);
  if (move === null) throw new Error('the bot has no legal way to end its turn');
  return move;
}
