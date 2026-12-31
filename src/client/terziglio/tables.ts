import { BURIED } from '../../terziglio/calling.ts';
import type { TableView } from '../../terziglio/table.ts';
import type { AnyTable } from '../../views.ts';
import { answer } from '../answering.ts';
import type { Handing } from '../handing.ts';
import { mine, shownTable } from '../store.ts';
import { tableOf } from '../tables.ts';

export const GAME = 'terziglio';

export function terziglioTable(table: AnyTable): TableView {
  return tableOf(GAME, table);
}

export function handing(): Handing | null {
  const shown = shownTable();
  const phase = shown === null || !mine() ? null : terziglioTable(shown).phase;
  if (phase === 'bury') return { count: BURIED, ready: 'scarto', barred: () => null, give: cards => { answer({ type: 'bury', cards }); } };
  if (phase !== 'repay') return null;
  return { count: 1, ready: 'ridò questa', barred: () => null, give: ([card]) => { if (card !== undefined) answer({ type: 'repay', card }); } };
}
