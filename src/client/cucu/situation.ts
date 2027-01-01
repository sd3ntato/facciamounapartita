import { nextAlive } from '../../game/alive.ts';
import type { TableView } from '../../cucu/table.ts';
import { entry } from '../../game/errors.ts';
import { cardName } from '../../game/neapolitan.ts';
import type { AnyView } from '../../views.ts';
import { ownSeat, rivals, type Sentence, told } from '../review/situation.ts';
import { seatName } from '../seat.ts';
import { livesOf } from './look.ts';
import type { Situation } from '../page.ts';

function before(view: AnyView, { players, taken }: TableView, seat: number): Sentence {
  const { said } = entry(players, seat, 'player');
  if (said === null) return null;
  if (said === 'keeps') return `${seatName(view, seat)} ha tenuto la sua carta.`;
  return taken === null ? `${seatName(view, seat)} ha cambiato la sua carta.` : `${seatName(view, seat)} ha cambiato con te e ora ha la tua vecchia carta, ${cardName(taken)}.`;
}

export function situation(view: AnyView, table: TableView): Situation {
  const { dealer, hand, players } = table;
  const own = ownSeat(view);
  const { lives } = entry(players, own, 'player');
  return { asked: 'tieni la carta o la cambi?', context: told(
    ...rivals(view).map(seat => before(view, table, seat)),
    `La tua carta è ${cardName(entry(hand ?? [], 0, 'card'))}.`,
    dealer === own ? 'Hai dato tu le carte e parli per ultimo: se cambi, peschi dal mazzo.' : `Se cambi, prendi la carta di ${seatName(view, nextAlive(table, own))}, che non vedi.`,
    `${lives === 1 ? 'Ti resta' : 'Ti restano'} ${livesOf(lives)}.`,
  ) };
}
