import { pointOf } from '../../stoppa/point.ts';
import { potOf } from '../../stoppa/stakes.ts';
import type { TableView } from '../../stoppa/table.ts';
import type { AnyView } from '../../views.ts';
import { amountOf } from '../betting/chips.ts';
import { bets } from '../betting/situation.ts';
import { cardsOf } from '../counting.ts';
import { told } from '../review/situation.ts';
import { countedNow, potName } from './board.ts';
import { described } from './note.ts';

export function situation(view: AnyView, table: TableView): string {
  const { contest, hand, phase, players } = table;
  if (phase === 'open') return told('Le puntate sono finite e comincia la stoppata: la prima carta la metti tu.', `Hai ${cardsOf(hand?.length ?? 0)}, e chi resta per primo senza vince.`);
  const first = players.every(({ standing }) => standing === 'waiting');
  return told(`Si gioca il ${potName(contest)}, da ${amountOf(potOf(contest, players.length))}.`, `Hai ${described(pointOf(countedNow(table)))}.`, first ? 'Parli per primo, prima degli altri.' : bets(view, players));
}
