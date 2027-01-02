import { entry } from '../../game/errors.ts';
import { cardName } from '../../game/neapolitan.ts';
import type { TableView } from '../../rubamazzo/table.ts';
import type { AnyView } from '../../views.ts';
import { cardsOf } from '../counting.ts';
import { ownSeat, rivals, told } from '../review/situation.ts';
import { seatName } from '../seat.ts';
import type { Situation } from '../page.ts';

function gathered(view: AnyView, { players }: TableView, seat: number): string {
  const { top, won } = entry(players, seat, 'player');
  return top === null ? `${seatName(view, seat)} non ha ancora un mazzo da rubare.` : `Il mazzo di ${seatName(view, seat)} ha ${cardsOf(won)}, in cima ${cardName(top)}.`;
}

export function situation(view: AnyView, table: TableView): Situation {
  const { top, won } = entry(table.players, ownSeat(view), 'player');
  return { asked: 'che carta giochi? trascinala sul tavolo, o su un mazzo per rubarlo', context: told(top === null ? 'Non hai ancora preso niente.' : `Il tuo mazzo ha ${cardsOf(won)}, in cima ${cardName(top)}.`, ...rivals(view).map(seat => gathered(view, table, seat)), table.stock === 0 ? 'Le carte da dare sono finite.' : `Da dare restano ${cardsOf(table.stock)}.`) };
}
