import type { TableView } from '../../pinnacola/table.ts';
import type { AnyView } from '../../views.ts';
import { scattered } from '../laying/scattered.ts';
import { laidAsked, laidSituation } from '../laying/situation.ts';
import type { Situation } from '../page.ts';

export function situation(view: AnyView, table: TableView): Situation {
  return { asked: laidAsked(table.phase, 'discards'), context: laidSituation(view, table, scattered(table.phase, table.pile.length, 'discards')) };
}
