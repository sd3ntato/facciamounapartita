import { WILD, pointsOf } from '../../seven/points.ts';
import type { TableView } from '../../seven/table.ts';
import { entry } from '../../game/errors.ts';
import type { AnyView } from '../../views.ts';
import { amountOf } from '../betting/chips.ts';
import { left, rivals, told } from '../review/situation.ts';
import { seatName } from '../seat.ts';
import type { Situation } from '../page.ts';

function standing(view: AnyView, { players }: TableView, seat: number): string {
  const { open, stake } = entry(players, seat, 'player');
  if (open.length === 0) return `${seatName(view, seat)} ha puntato ${amountOf(stake)} e si è fermato alla prima carta, che è coperta.`;
  return `${seatName(view, seat)} ha puntato ${amountOf(stake)} e si è fermato con ${pointsOf(open)} scoperto e una carta coperta.`;
}

export function situation(view: AnyView, table: TableView): Situation {
  const { gone, hand, phase, stock } = table;
  const staked = rivals(view).filter(seat => table.players[seat]?.standing === 'in');
  return { asked: 'chiedi un’altra carta o stai?', context: told(
    phase === 'bank' ? `Tieni il banco e hai ${pointsOf(hand ?? [])}: a pari punti vinci tu.` : `Hai ${pointsOf(hand ?? [])}, e il banco gioca dopo di te.`,
    ...staked.map(seat => standing(view, table, seat)), left(stock), gone.includes(WILD) ? 'La matta è già uscita.' : null,
  ) };
}
