import { renderPiles } from './piles.ts';
import { renderSpread, spreadOpen } from './spread.ts';

const STACKED = 4;

export function renderHeap(stock: number, pile: readonly number[], drawing: boolean): void {
  renderSpread(pile);
  renderPiles({ stock: `mazzo ${String(stock)}`, pile: `scarti ${String(pile.length)}`, top: spreadOpen() ? [] : pile.slice(-STACKED) }, drawing, pile.length > 0);
}
