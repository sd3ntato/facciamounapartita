import type { TableView } from '../../burraco/table.ts';
import { element, make, show } from '../dom.ts';
import { back } from '../face.ts';
import { renderHeap } from '../laying/heap.ts';
import { renew } from '../renewing.ts';

export function renderPiles({ stock, pile, pots }: TableView, drawing: boolean): void {
  renderHeap(stock, pile, drawing);
  show('take', drawing);
  renew(element('pots', HTMLElement), [...Array.from({ length: pots }, back), make('span', '', pots === 1 ? 'pozzetto' : 'pozzetti')]);
  show('pots', pots > 0);
}
