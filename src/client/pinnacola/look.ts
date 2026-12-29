import type { TableView } from '../../pinnacola/table.ts';
import { sidedLook } from '../laying/siding.ts';
import type { Look } from '../page.ts';

export function look(table: TableView): Look {
  return sidedLook(table, () => []);
}
