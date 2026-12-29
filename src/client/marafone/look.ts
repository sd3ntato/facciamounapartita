import type { TableView } from '../../marafone/table.ts';
import type { Look } from '../page.ts';
import { placesOf } from '../tressette/look.ts';
import { turnOf } from '../trick/tables.ts';

export function look(table: TableView): Look {
  return { ...turnOf(table), over: table.phase === 'over', places: placesOf(table.players, table.quick, 'maraffa') };
}
