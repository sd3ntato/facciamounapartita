import type { TableView } from '../../canasta/table.ts';
import { sidedLook } from '../laying/siding.ts';
import type { Look } from '../page.ts';

export function look(table: TableView): Look {
  return sidedLook(table, ({ threes }) => (threes.length === 0 ? [] : [`${String(threes.length)} ${threes.length === 1 ? 'tre rosso' : 'tre rossi'}`]));
}
