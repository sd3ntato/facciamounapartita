import { holder } from '../../tressette/play.ts';
import type { TableView } from '../../tressette/table.ts';
import type { AnyView } from '../../views.ts';
import { left, THROWN, told } from '../review/situation.ts';
import { trickSituation } from '../trick/situation.ts';
import type { Situation } from '../page.ts';

export function situation(view: AnyView, table: TableView): Situation {
  return { asked: THROWN, context: told(left(table.stock), trickSituation(view, table, holder(table.trick), table.stock)) };
}
