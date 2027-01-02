import type { TableView } from '../../machiavelli/table.ts';
import type { AnyView } from '../../views.ts';
import { cardsOf } from '../counting.ts';
import { held } from '../laying/situation.ts';
import { left, told } from '../review/situation.ts';
import type { Situation } from '../page.ts';

export function situation(view: AnyView, { hand, players, settled, stock }: TableView): Situation {
  const groups = settled.length === 1 ? 'c’è un gruppo, e puoi riordinarlo' : `ci sono ${String(settled.length)} gruppi, e puoi riordinarli`;
  return { asked: 'cali o peschi? trascina le carte sul tavolo e tocca «fine turno», oppure tocca il mazzo', context: told(`Sul tavolo ${groups} per calare.`, `Hai ${cardsOf(hand?.length ?? 0)}.`, held(view, players), left(stock)) };
}
