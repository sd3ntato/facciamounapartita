import type { TableView } from '../../burraco/table.ts';
import { element, make, show } from '../dom.ts';
import { back } from '../face.ts';
import { renderPiles as render } from '../laying/piles.ts';
import { renew } from '../renewing.ts';
import { renderSpread, spreadOpen } from './spread.ts';

const STACKED = 4;

export function renderPiles({ stock, pile, pots }: TableView, drawing: boolean): void {
  renderSpread(pile, drawing);
  render({ stock: `mazzo ${String(stock)}`, pile: `scarti ${String(pile.length)}`, top: spreadOpen() ? [] : pile.slice(-STACKED) }, drawing, pile.length > 0);
  renew(element('pots', HTMLElement), [...Array.from({ length: pots }, back), make('span', '', pots === 1 ? 'pozzetto' : 'pozzetti')]);
  show('pots', pots > 0);
}
