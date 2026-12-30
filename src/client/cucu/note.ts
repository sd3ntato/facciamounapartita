import { nextAlive } from '../../cucu/deal.ts';
import type { Result } from '../../cucu/state.ts';
import type { TableView } from '../../cucu/table.ts';
import { card, rankName } from '../../game/neapolitan.ts';
import type { AnyView } from '../../views.ts';
import { listed } from '../listing.ts';
import { seatName, seatStatus } from '../seat.ts';

function lost(view: AnyView, { lowest, counts }: Result): string {
  if (!counts) return 'uscirebbero tutti: la mano non conta';
  const names = listed(lowest.map(seat => seatName(view, seat)));
  if (lowest.length > 1) return `${names} perdono una vita`;
  return lowest[0] === view.you ? 'perdi una vita' : `${names} perde una vita`;
}

function asked(view: AnyView, table: TableView): string {
  const { turn, dealer, taken } = table;
  const choice = turn === dealer ? 'tieni o peschi?' : `tieni o cambi con ${seatName(view, nextAlive(table, turn))}?`;
  return taken === null ? `tocca a te: ${choice}` : `ti hanno preso ${card(taken).rank === 1 ? 'l’asso' : `il ${rankName(card(taken).rank)}`}: ${choice}`;
}

export function note(view: AnyView, table: TableView): string {
  const { phase, result, turn } = table;
  if (phase === 'over') return 'partita finita';
  if (result !== null) return lost(view, result);
  return turn === view.you ? asked(view, table) : `tocca a ${seatStatus(view, turn)}`;
}
