import { holder } from '../../tarocchino/cards.ts';
import type { TableView } from '../../tarocchino/table.ts';
import type { AnyView } from '../../views.ts';
import { partner, told } from '../review/situation.ts';
import { trickSituation } from '../trick/situation.ts';

export function situation(view: AnyView, table: TableView): string {
  if (table.phase === 'bury') return told('Hai dato tu le carte e ne hai due in più: prima di cominciare le scarti, e contano tra le tue prese.', partner(view));
  return trickSituation(view, table, holder(table.trick), 0);
}
