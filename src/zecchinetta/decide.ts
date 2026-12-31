import { RAISES } from '../game/betting.ts';
import { entry } from '../game/errors.ts';
import { shuffledAs } from '../game/random.ts';
import type { Play } from './moves.ts';
import { mostFor } from './play.ts';
import type { TableView } from './table.ts';

const MOODS = [0, 1, 5, 5, 10] as const;

export function decide(table: TableView, seat: number): Play {
  const { lanes, stock, deal } = table;
  const mood = entry(shuffledAs(MOODS, `${String(deal)} ${String(stock)} ${String(seat)}`), 0, 'mood');
  const most = Math.min(mood, mostFor(table, seat));
  const chips = [...RAISES].reverse().find(raise => raise <= most);
  const open = lanes.filter(({ fate }) => fate === 'open');
  const { card } = entry(shuffledAs(open, `${String(seat)} ${String(stock)}`), 0, 'lane');
  return chips === undefined ? { type: 'pass' } : { type: 'stake', card, chips };
}
