import type { TableView } from '../../burraco/table.ts';
import { sidedLook } from '../laying/siding.ts';
import type { Look } from '../page.ts';

export function look(table: TableView): Look {
  const { alone } = table;
  return sidedLook(table, ({ pot }, seat) => [...pot ? ['pozzetto'] : [], ...alone === null ? [] : [seat === alone ? 'da solo' : 'in coppia']]);
}
