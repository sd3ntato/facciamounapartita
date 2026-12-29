import type { TableView } from '../../rubamazzo/table.ts';
import type { AnyView } from '../../views.ts';
import { seatName, seatStatus } from '../seat.ts';
import { laying } from '../taking/laying.ts';

function robbery(view: AnyView, seat: number, from: number): string {
  const thief = seat === view.you ? 'rubi' : `${seatName(view, seat)} ruba`;
  return from === view.you ? `${thief} il tuo mazzo!` : `${thief} il mazzo di ${seatName(view, from)}!`;
}

export function note(view: AnyView, { phase, turn, take }: TableView): string {
  if (phase === 'over') return 'partita finita';
  if (take !== null && take.from !== null) return robbery(view, take.seat, take.from);
  if (take !== null) return take.seat === view.you ? 'prendi tu' : `prende ${seatName(view, take.seat)}`;
  if (laying.choice !== null) return 'scegli cosa prendere';
  return turn === view.you ? 'tocca a te: gioca una carta' : `tocca a ${seatStatus(view, turn)}`;
}
