import { SHORTEST_MELD } from '../../game/meld.ts';
import { makeMeld } from '../../machiavelli/meld.ts';
import type { TableView } from '../../machiavelli/table.ts';
import { element } from '../dom.ts';
import { standing } from '../french.ts';
import { type Reading, renderLaid } from '../laying/board.ts';
import { laidTable } from '../laying/laying.ts';
import { renderStock } from '../laying/piles.ts';
import { finished, inRow, played, untouched } from './arranging.ts';

function read(cards: readonly number[]): Reading {
  const valid = makeMeld(cards) !== null;
  return { cards: inRow(cards).map(id => standing(id, null)), caption: valid || cards.length < SHORTEST_MELD ? '' : 'non valida' };
}

export function renderBoard(table: TableView, mine: boolean, you: number | null): void {
  const playing = mine && table.phase === 'play';
  renderStock(`mazzo ${String(table.stock)}`, playing && played(table) === 0);
  element('done', HTMLButtonElement).disabled = !playing || !finished(table);
  element('restore', HTMLButtonElement).disabled = !playing || untouched(table);
  renderLaid(laidTable(table), playing, you !== null, { meld: () => { throw new Error('every group is on the move here'); }, group: read, must: [] });
}
