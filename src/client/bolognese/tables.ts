import { BURIED } from '../../bolognese/calling.ts';
import type { TableView } from '../../bolognese/table.ts';
import type { AnyTable } from '../../views.ts';
import type { Handing } from '../handing.ts';
import { mine, shownTable } from '../store.ts';
import { tableOf } from '../tables.ts';
import { burying } from '../tarocchino/tables.ts';

export const GAME = 'terziglio-bolognese';

export function bologneseTable(table: AnyTable): TableView {
  return tableOf(GAME, table);
}

export function handing(): Handing | null {
  const shown = shownTable();
  return shown === null || !mine() || bologneseTable(shown).phase !== 'bury' ? null : burying(BURIED);
}
