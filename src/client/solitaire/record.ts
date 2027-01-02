import type { SolitaireName } from '../../solitaire/puzzle.ts';
import { count } from '../shapes.ts';

function keyOf(slot: SolitaireName): string {
  return `${slot}-record`;
}

export function savedRecord(slot: SolitaireName): number | null {
  const text = localStorage.getItem(keyOf(slot));
  return text === null ? null : count(JSON.parse(text));
}

export function beaten(slot: SolitaireName, moves: number): string {
  const before = savedRecord(slot);
  if (before !== null && moves >= before) return '';
  localStorage.setItem(keyOf(slot), JSON.stringify(moves));
  return before === null ? '' : `nuovo record, prima erano ${String(before)} mosse`;
}
