import { card } from '../game/neapolitan.ts';
import type { Play } from './moves.ts';
import type { TableView } from './table.ts';

const ENOUGH: readonly number[] = [7, 6, 6];
const FEWEST = 2;

export function decide({ hand, taken, players }: TableView): Play {
  const [held] = hand ?? [];
  if (held === undefined) throw new Error('a bot cannot play without its hand');
  const { rank } = card(held);
  if (taken !== null) return { type: rank > card(taken).rank ? 'hold' : 'trade' };
  const alive = players.filter(({ lives }) => lives > 0).length;
  const enough = ENOUGH[alive - FEWEST];
  if (enough === undefined) throw new Error(`nobody plays with ${String(alive)} players`);
  return { type: rank >= enough ? 'hold' : 'trade' };
}
