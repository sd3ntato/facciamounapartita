import { entry, Stranded } from '../../game/errors.ts';
import type { Meld } from '../../game/meld.ts';
import type { Draft } from '../../game/laid.ts';
import type { Play } from '../moves.ts';
import type { TableView } from '../table.ts';
import { bestPlan, type Plan, type Position } from './plan.ts';
import { finishes, handOf } from './rehearsal.ts';
import { without } from './split.ts';
import { type Sides, spots } from '../../game/spots.ts';
import { bestSwap, type Swap } from './swaps.ts';

export function staged(draft: readonly Draft[], groups: readonly Meld[]): boolean {
  return draft.map(group => group.cards.join()).join(';') === groups.map(meld => meld.cards.join()).join(';');
}

export function staging(table: TableView, groups: readonly Meld[], sides: Sides): Extract<Play, { readonly type: 'stage' }> {
  const places = spots(table, groups, sides);
  return { type: 'stage', groups: groups.map((meld, key) => ({ key, cards: meld.cards, at: entry(places, key, 'place') })), live: false };
}

function swapping(table: TableView, position: Position, plan: Plan | null): Swap | null {
  const loose = without(position.hand, table.draft.flatMap(group => group.cards));
  if (position.opened) return bestSwap(position, loose, table.melds.length);
  if (plan === null || plan.groups.length === 0) return null;
  return bestSwap({ ...position, hand: loose, melds: [...position.melds, ...plan.groups], opened: true }, loose, table.melds.length);
}

function playing(table: TableView, position: Position, sides: Sides): Play | null {
  const plan = bestPlan(position);
  if (plan !== null && !staged(table.draft, plan.groups)) return staging(table, plan.groups, sides);
  const swap = swapping(table, position, plan);
  if (swap !== null && (plan === null || swap.worth > plan.worth)) return { type: 'swap', meld: swap.meld, card: swap.card };
  if (plan === null) return null;
  const [first] = plan.attached;
  return first === undefined ? { type: 'discard', card: plan.discard } : { type: 'attach', meld: first.meld, cards: [first.card] };
}

export function nextPlay(table: TableView, seat: number, watching: readonly number[]): Play | null {
  return playing(table, { hand: handOf(table), melds: table.melds, opened: entry(table.players, seat, 'player').opened, taken: table.taken, top: table.discard }, { own: seat, watching });
}

export function decide(table: TableView, seat: number, watching: readonly number[]): Play {
  if (table.phase === 'draw') return { type: table.discard !== null && finishes(table, seat, nextPlay) ? 'take' : 'draw' };
  const move = nextPlay(table, seat, watching);
  if (move === null) throw new Stranded('the bot has no legal way to end its turn');
  return move;
}
