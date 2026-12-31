import { discardable } from '../../tarocchino/cards.ts';
import { BURIED } from '../../tarocchino/moves.ts';
import type { TableView } from '../../tarocchino/table.ts';
import type { AnyTable } from '../../views.ts';
import { answer } from '../answering.ts';
import type { Handing } from '../handing.ts';
import { mine, shownTable } from '../store.ts';
import { tableOf } from '../tables.ts';

export const GAME = 'tarocchino';

export function tarocchinoTable(table: AnyTable): TableView {
  return tableOf(GAME, table);
}

export function handing(): Handing | null {
  const shown = shownTable();
  if (shown === null || !mine() || tarocchinoTable(shown).phase !== 'bury') return null;
  return { count: BURIED, ready: 'scarto', barred: id => (discardable(id) ? null : 'le carte da 5 punti non si scartano'), give: cards => { answer({ type: 'bury', cards }); } };
}
