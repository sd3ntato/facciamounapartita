import { entry } from '../game/errors.ts';
import { shuffledAs } from '../game/random.ts';
import type { Play } from './moves.ts';
import type { TableView } from './table.ts';

const WARY = [true, true, true, false, false];

export function decide(table: TableView): Play {
  const { source, nudged, players } = table;
  if (source === null) throw new Error('there is nobody to pull a card from');
  const { cards } = entry(players, source, 'player');
  const seed = JSON.stringify(table);
  const wary = cards > 1 && entry(shuffledAs(WARY, seed), 0, 'mood');
  const choices = Array.from({ length: cards }, (_, at) => at).filter(at => !wary || at !== nudged);
  return { type: 'pull', at: entry(shuffledAs(choices, seed), 0, 'choice') };
}
