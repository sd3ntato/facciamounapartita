import type { TableView } from '../../burraco/table.ts';
import { sideOf } from '../../game/sides.ts';
import type { AnyView } from '../../views.ts';
import { laidAsked, laidSituation } from '../laying/situation.ts';
import { scattered } from '../laying/scattered.ts';
import { ownSeat } from '../review/situation.ts';
import type { Situation } from '../page.ts';

function pots({ sides }: TableView, own: number): string {
  const [mine, theirs] = [sides[own]?.pot === true, sides.some(({ pot }, side) => side !== own && pot)];
  if (mine && theirs) return 'I pozzetti sono già stati presi tutti e due.';
  if (mine) return 'Il pozzetto l’hai già preso, gli avversari no.';
  return theirs ? 'Gli avversari hanno già preso il pozzetto, tu no.' : 'Nessuno ha ancora preso il pozzetto.';
}

export function situation(view: AnyView, table: TableView): Situation {
  const { phase, pile } = table;
  return { asked: laidAsked(phase, 'discards'), context: laidSituation(view, table, scattered(phase, pile.length, 'discards'), pots(table, sideOf(ownSeat(view)))) };
}
