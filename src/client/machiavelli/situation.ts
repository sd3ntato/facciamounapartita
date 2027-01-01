import type { TableView } from '../../machiavelli/table.ts';
import type { AnyView } from '../../views.ts';
import { cardsOf } from '../counting.ts';
import { held } from '../laying/situation.ts';
import { left, told } from '../review/situation.ts';

export function situation(view: AnyView, { hand, players, settled, stock }: TableView): string {
  const groups = settled.length === 1 ? 'un gruppo' : `${String(settled.length)} gruppi`;
  return told(`Sul tavolo c${settled.length === 1 ? '’è' : 'i sono'} ${groups}, e puoi riordinarli per calare.`, `Hai ${cardsOf(hand?.length ?? 0)}.`, held(view, players), left(stock));
}
