import { handOf } from '../scala40/bot/rehearsal.ts';
import { staged, staging } from '../scala40/bot/decide.ts';
import type { TableView } from '../scala40/table.ts';
import type { Play } from './moves.ts';
import { bestPlan, melded } from './plan.ts';

export function nextPlay(table: TableView, seat: number, watching: readonly number[]): Play {
  const { groups, discard } = bestPlan(handOf(table), table.taken, [table.discard, table.beneath].filter(id => id !== null));
  return staged(table.draft, groups) ? { type: 'discard', card: discard } : staging(table, groups, { own: seat, watching });
}

export function decide(table: TableView, seat: number, watching: readonly number[]): Play {
  if (table.phase !== 'draw') return nextPlay(table, seat, watching);
  const hand = handOf(table);
  return { type: table.discard !== null && melded([...hand, table.discard]) > melded(hand) ? 'take' : 'draw' };
}
