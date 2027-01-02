import { entry } from '../../game/errors.ts';
import type { TableView } from '../../telesina/table.ts';
import { HAND } from '../../telesina/worth.ts';
import type { AnyView } from '../../views.ts';
import { amountOf } from '../betting/chips.ts';
import { betAsked, bets } from '../betting/situation.ts';
import { ownSeat, rivals, told } from '../review/situation.ts';
import { seatName } from '../seat.ts';
import { handName } from './names.ts';
import type { Situation } from '../page.ts';

export function situation(view: AnyView, table: TableView): Situation {
  const { hand, players, pot } = table;
  const dealt = entry(players, ownSeat(view), 'player').open.length;
  const missing = HAND - 1 - dealt;
  const shown = rivals(view).filter(seat => players[seat]?.standing !== 'out').map(seat => `${seatName(view, seat)} mostra ${handName(entry(players, seat, 'player').open, table)}.`);
  return { asked: betAsked(players, 'checks'), context: told(
    missing === 0 ? 'Le carte sono tutte date: è l’ultimo giro di puntate.' : missing === 1 ? 'Manca ancora una carta a testa.' : `Mancano ancora ${String(missing)} carte a testa.`,
    `Con la coperta hai ${handName(hand ?? [], table)}.`, ...shown,
    `Nel piatto ci sono ${amountOf(pot)}.`, bets(view, players),
  ) };
}
