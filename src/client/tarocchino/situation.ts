import { holder } from '../../tarocchino/cards.ts';
import type { TableView } from '../../tarocchino/table.ts';
import type { AnyView } from '../../views.ts';
import { partner, THROWN, told } from '../review/situation.ts';
import { trickSituation } from '../trick/situation.ts';
import type { Situation } from '../page.ts';

export function situation(view: AnyView, table: TableView): Situation {
  if (table.phase === 'bury') return { asked: 'quali 2 carte scarti? toccale, poi tocca «scarto»', context: told('Hai dato tu le carte e ne hai due in più: prima di cominciare le scarti, e contano tra le tue prese.', partner(view)) };
  return { asked: THROWN, context: trickSituation(view, table, holder(table.trick), 0) };
}
