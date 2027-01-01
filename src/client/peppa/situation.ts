import { entry } from '../../game/errors.ts';
import { GIVEN } from '../../peppa/moves.ts';
import { holder } from '../../peppa/play.ts';
import type { TableView } from '../../peppa/table.ts';
import type { AnyView } from '../../views.ts';
import { pointsOf } from '../counting.ts';
import { ownSeat, rivals, type Sentence, told } from '../review/situation.ts';
import { seatName } from '../seat.ts';
import { trickSituation } from '../trick/situation.ts';

function burdened(view: AnyView, { players }: TableView): Sentence {
  const own = entry(players, ownSeat(view), 'player').points;
  const [worst] = rivals(view).sort((one, other) => entry(players, other, 'player').points - entry(players, one, 'player').points);
  const most = worst === undefined ? 0 : entry(players, worst, 'player').points;
  if (own === 0 && most === 0) return 'Nessuno ha ancora preso punti.';
  return worst === undefined || most === 0 ? `Finora hai preso ${pointsOf(own)}, gli altri niente.` : `Finora hai preso ${pointsOf(own)}, ${seatName(view, worst)} ${String(most)}.`;
}

export function situation(view: AnyView, table: TableView): string {
  const { phase, players, step, trick } = table;
  if (phase === 'give') return `La mano non è ancora cominciata: passi ${String(GIVEN)} carte a ${seatName(view, (ownSeat(view) + step) % players.length)}, e ne ricevi altrettante senza sapere quali.`;
  return told(trickSituation(view, table, holder(trick), 0), burdened(view, table));
}
