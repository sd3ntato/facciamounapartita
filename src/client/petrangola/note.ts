import type { Result } from '../../petrangola/state.ts';
import type { TableView } from '../../petrangola/table.ts';
import type { AnyView } from '../../views.ts';
import { listed } from '../listing.ts';
import { seatName, seatStatus } from '../seat.ts';
import { worthName } from './names.ts';

function lost(view: AnyView, { lowest, counts }: Result): string {
  if (!counts) return 'uscirebbero tutti: la mano non conta';
  const names = listed(lowest.map(seat => seatName(view, seat)));
  if (lowest.length > 1) return `${names} perdono un gettone`;
  return lowest[0] === view.you ? 'perdi un gettone' : `${names} perde un gettone`;
}

export function note(view: AnyView, { phase, result, turn, hand, knocker }: TableView): string {
  if (phase === 'over') return 'partita finita';
  if (result !== null) return lost(view, result);
  if (turn !== view.you) return phase === 'peek' ? `${seatStatus(view, turn)} guarda il monte` : `tocca a ${seatStatus(view, turn)}`;
  const own = `hai ${worthName(hand ?? [])}`;
  if (phase === 'peek') return `${own}: tieni le tue o prendi il monte?`;
  return knocker === null ? `${own}: cambia o bussa` : `${own}, ultimo turno: ${seatName(view, knocker)} ha bussato`;
}
