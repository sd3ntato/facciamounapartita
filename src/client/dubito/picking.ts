import { MOST } from '../../dubito/moves.ts';
import { answer } from '../answering.ts';
import { pickAlso, pickedCards } from '../picking.ts';
import { changed, mine, shownTable } from '../store.ts';
import { tableOf } from '../tables.ts';

export function canLay(): boolean {
  const table = shownTable();
  return table !== null && tableOf('dubito', table).phase === 'play' && mine();
}

export function layPicked(): void {
  const cards = pickedCards();
  if (canLay() && cards.length > 0) answer({ type: 'claim', cards });
}

export function layWith(id: number): void {
  pickAlso(id, MOST);
  layPicked();
  changed();
}
