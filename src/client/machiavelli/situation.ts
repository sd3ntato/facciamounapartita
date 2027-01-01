import type { TableView } from '../../machiavelli/table.ts';
import type { AnyView } from '../../views.ts';
import { cardsOf } from '../counting.ts';
import { held } from '../laying/situation.ts';
import { left, told } from '../review/situation.ts';
import type { Situation } from '../page.ts';

export function situation(view: AnyView, { hand, players, settled, stock }: TableView): Situation {
  const groups = settled.length === 1 ? 'un gruppo' : `${String(settled.length)} gruppi`;
  return { asked: 'cali o peschi? trascina le carte sul tavolo e tocca «fine turno», oppure tocca il mazzo', context: told(`Sul tavolo c${settled.length === 1 ? '’è' : 'i sono'} ${groups}, e puoi riordinarli per calare.`, `Hai ${cardsOf(hand?.length ?? 0)}.`, held(view, players), left(stock)) };
}
