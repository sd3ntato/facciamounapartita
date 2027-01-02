import { entry } from '../../game/errors.ts';
import { OPENING } from '../../scala40/play.ts';
import type { TableView } from '../../scala40/table.ts';
import type { AnyView } from '../../views.ts';
import { laidAsked, laidSituation } from '../laying/situation.ts';
import { ownSeat, rivals, told } from '../review/situation.ts';
import { seatName } from '../seat.ts';
import type { Situation } from '../page.ts';

function opened(view: AnyView, { players }: TableView): string {
  if (players.every(player => player.opened)) return 'Avete già aperto tutti.';
  const own = entry(players, ownSeat(view), 'player').opened ? 'Hai già aperto.' : `Non hai ancora aperto: servono ${String(OPENING)} punti.`;
  return told(own, ...rivals(view).map(seat => (entry(players, seat, 'player').opened ? `${seatName(view, seat)} ha già aperto.` : `${seatName(view, seat)} non ha ancora aperto.`)));
}

export function situation(view: AnyView, table: TableView): Situation {
  return { asked: laidAsked(table.phase, 'well'), context: laidSituation(view, table, table.game === 'ramino' ? 'Qui si cala tutto insieme, solo per chiudere.' : opened(view, table)) };
}
