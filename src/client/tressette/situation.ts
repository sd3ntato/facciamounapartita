import { holder } from '../../tressette/play.ts';
import type { TableView } from '../../tressette/table.ts';
import type { AnyView } from '../../views.ts';
import { left, told } from '../review/situation.ts';
import { trickSituation } from '../trick/situation.ts';

export function situation(view: AnyView, table: TableView): string {
  return told(left(table.stock), trickSituation(view, table, holder(table.trick), table.stock));
}
