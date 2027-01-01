import type { TableView } from '../../pinnacola/table.ts';
import type { AnyView } from '../../views.ts';
import { scattered } from '../laying/scattered.ts';
import { laidSituation } from '../laying/situation.ts';

export function situation(view: AnyView, table: TableView): string {
  return laidSituation(view, table, scattered(table.phase, table.pile.length));
}
