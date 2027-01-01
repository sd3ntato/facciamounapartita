import type { TableView } from '../../briscola/table.ts';
import { holderOf } from '../../briscola/weighing.ts';
import { card, suitName } from '../../game/neapolitan.ts';
import type { AnyView } from '../../views.ts';
import { left, THROWN, told } from '../review/situation.ts';
import { trickSituation } from '../trick/situation.ts';
import type { Situation } from '../page.ts';

export function situation(view: AnyView, table: TableView): Situation {
  const { stock, trick, trump } = table;
  const { suit } = card(trump);
  return { asked: THROWN, context: told(`La briscola è ${suitName(suit)}.`, left(stock), trickSituation(view, table, holderOf(trick, suit), stock)) };
}
