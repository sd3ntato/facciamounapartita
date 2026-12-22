import type { TableView } from '../../scala40/table.ts';
import { renderPiles as render } from '../laying/piles.ts';

export function renderPiles({ stock, discard, beneath }: TableView, drawing: boolean): void {
  render({ stock: `mazzo ${String(stock)}`, pile: 'pozzo', top: [beneath, discard].filter(id => id !== null) }, drawing, drawing);
}
