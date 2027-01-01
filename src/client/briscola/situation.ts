import type { TableView } from '../../briscola/table.ts';
import { holderOf } from '../../briscola/weighing.ts';
import { card, suitName } from '../../game/neapolitan.ts';
import type { AnyView } from '../../views.ts';
import { left, told } from '../review/situation.ts';
import { trickSituation } from '../trick/situation.ts';

export function situation(view: AnyView, table: TableView): string {
  const { stock, trick, trump } = table;
  const { suit } = card(trump);
  return told(`La briscola è ${suitName(suit)}.`, left(stock), trickSituation(view, table, holderOf(trick, suit), stock));
}
