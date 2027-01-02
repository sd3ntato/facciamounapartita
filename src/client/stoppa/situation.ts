import { cardName } from '../../game/neapolitan.ts';
import { pointOf, pointsOf } from '../../stoppa/point.ts';
import { isBig, potOf } from '../../stoppa/stakes.ts';
import type { TableView } from '../../stoppa/table.ts';
import type { AnyView } from '../../views.ts';
import { amountOf } from '../betting/chips.ts';
import { betAsked, bets } from '../betting/situation.ts';
import { cardsOf } from '../counting.ts';
import { listed } from '../listing.ts';
import type { Situation } from '../page.ts';
import { told } from '../review/situation.ts';
import { countedNow, potName } from './board.ts';

function point(table: TableView): string {
  const group = pointOf(countedNow(table));
  const worth = `${listed(group.map(cardName))}, ${String(pointsOf(group))} punti`;
  return isBig(table.contest) ? `Le carte accese sono il tuo punto: ${worth}.` : `Contano solo le carte accese, appena arrivate. Il tuo punto è ${worth}.`;
}

export function situation(view: AnyView, table: TableView): Situation {
  const { contest, hand, phase, players } = table;
  if (phase === 'open') return { asked: 'da che carta parti? toccala o trascinala sul tavolo', context: told('Le puntate sono finite e comincia la stoppata: la prima carta la metti tu.', `Hai ${cardsOf(hand?.length ?? 0)}, e chi resta per primo senza vince.`) };
  const first = players.every(({ standing }) => standing === 'waiting');
  return { asked: betAsked(players, 'passes'), context: told(`Si gioca il ${potName(contest)}, da ${amountOf(potOf(contest, players.length))}.`, point(table), first ? 'Parli per primo.' : bets(view, players)) };
}
