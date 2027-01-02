import type { ClaimView, TableView } from '../../dubito/table.ts';
import { entry } from '../../game/errors.ts';
import type { AnyView } from '../../views.ts';
import { cardsOf } from '../counting.ts';
import type { Situation } from '../page.ts';
import { ownSeat, rivals, told } from '../review/situation.ts';
import { seatName } from '../seat.ts';
import { claimed } from './names.ts';
import { theRanks } from './note.ts';

function laid(view: AnyView, { players, stock }: TableView, { count, rank, seat }: ClaimView): string {
  const { cards } = entry(players, seat, 'player');
  return told(
    `${seatName(view, seat)} dice di aver calato ${claimed(rank, count)}, e in mano ha ancora ${cardsOf(cards)}.`,
    stock === 0 ? 'Sotto non ci sono altre carte.' : stock === 1 ? 'Sotto ce n’è un’altra.' : `Sotto ce ne sono altre ${String(stock)}.`,
  );
}

function ahead(view: AnyView, { players }: TableView): string {
  const [next] = rivals(view).sort((one, other) => entry(players, one, 'player').cards - entry(players, other, 'player').cards);
  const seat = next ?? ownSeat(view);
  return `Il più vicino a finire è ${seatName(view, seat)}, con ${cardsOf(entry(players, seat, 'player').cards)}.`;
}

export function situation(view: AnyView, table: TableView): Situation {
  const { claim, rank } = table;
  const turn = `Adesso tocca calare ${theRanks(rank)}.`;
  if (claim === null) return { asked: 'che carte cali? toccale, poi tocca «calo»', context: told('Sul tavolo non c’è niente: cominci tu.', turn, ahead(view, table)) };
  return { asked: 'dubiti o cali? per calare tocca le carte, poi «calo»', context: told(laid(view, table, claim), turn) };
}
