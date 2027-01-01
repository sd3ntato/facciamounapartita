import { valueOf } from '../../scopa/taking.ts';
import type { TableView } from '../../scopa/table.ts';
import type { AnyView } from '../../views.ts';
import { cardsOf } from '../counting.ts';
import { left, ownSeat, partner, rivals, THROWN, told } from '../review/situation.ts';
import { seatName } from '../seat.ts';
import type { Situation } from '../page.ts';

function spread({ lying, matta }: TableView): string {
  const [only, ...others] = lying;
  if (only === undefined) return 'La tavola è vuota.';
  return others.length === 0 ? 'In tavola c’è una carta sola.' : `Le carte in tavola fanno ${String(lying.reduce((sum, id) => sum + valueOf(id, matta), 0))} in tutto.`;
}

export function situation(view: AnyView, table: TableView): Situation {
  const { hand, players, stock } = table;
  const seats = players.length;
  const taken = (side: number): number => players.reduce((sum, { won }, seat) => sum + (seat % 2 === side ? won : 0), 0);
  const counts = seats === 2 ? rivals(view).map(seat => `Finora hai preso ${cardsOf(taken(ownSeat(view) % 2))}, ${seatName(view, seat)} ${String(taken(seat % 2))}.`) : seats === 4 ? [`Finora la tua coppia ha preso ${cardsOf(taken(ownSeat(view) % 2))}, l’altra ${String(taken((ownSeat(view) + 1) % 2))}.`] : [];
  return { asked: THROWN, context: told(spread(table), `Hai ancora ${cardsOf(hand?.length ?? 0)} in mano.`, table.game === 'scopone-scientifico' ? null : left(stock), ...counts, partner(view)) };
}
