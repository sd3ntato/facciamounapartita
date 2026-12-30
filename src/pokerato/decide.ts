import { ceilingOf, topOf } from '../game/betting.ts';
import { entry } from '../game/errors.ts';
import { isJoker } from '../game/french.ts';
import { decide as decideRamino } from '../ramino/decide.ts';
import { melded } from '../ramino/plan.ts';
import type { Raise } from '../stoppa/moves.ts';
import type { Bet, Play } from './moves.ts';
import { potOf } from './stakes.ts';
import { laidOf, type TableView } from './table.ts';

const EACH_MELDED = 0.55;
const EACH_JOKER = 1.6;
const UNKNOWN = 2;
const BETTING = 2.7;
const MARGIN = 1.1;
const FIRM: readonly { readonly by: Raise; readonly over: number }[] = [{ by: 10, over: 2.2 }, { by: 5, over: 1.6 }, { by: 1, over: 0.7 }];

function chanceOf(hand: readonly number[], { players }: TableView, seat: number): number {
  const own = (1 + EACH_MELDED * melded(hand)) * EACH_JOKER ** hand.filter(isJoker).length;
  const rivals = players.map(({ standing }, other) => (other === seat || standing === 'out' ? 0 : standing === 'in' ? BETTING : UNKNOWN));
  return own / (own + rivals.reduce<number>((sum, weight) => sum + weight, 0));
}

function bet(table: TableView, seat: number, hand: readonly number[]): Bet {
  const { players } = table;
  const own = entry(players, seat, 'player');
  const chance = chanceOf(hand, table, seat);
  const top = topOf(players);
  const fair = chance * players.filter(({ standing }) => standing !== 'out').length;
  const raised = own.standing === 'waiting' ? FIRM.find(({ by, over }) => fair >= over && top + by <= ceilingOf(players)) : undefined;
  if (raised !== undefined) return { type: 'raise', by: raised.by };
  const owed = top - own.bet;
  return top > 0 && chance * (potOf(players) + owed) > owed * MARGIN ? { type: 'stay' } : { type: 'pass' };
}

export function decide(table: TableView, seat: number, watching: readonly number[]): Play {
  if (table.hand === null) throw new Error('a bot cannot play without its hand');
  return table.phase === 'bet' ? bet(table, seat, table.hand) : decideRamino(laidOf(table), seat, watching);
}
