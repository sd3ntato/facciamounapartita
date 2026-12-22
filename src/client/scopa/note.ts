import type { TableView } from '../../scopa/table.ts';
import type { AnyView } from '../../views.ts';
import { seatName, seatStatus } from '../seat.ts';
import { laying } from './laying.ts';

export function note(view: AnyView, { phase, turn, take }: TableView): string {
  if (phase === 'over') return 'partita finita';
  if (phase === 'scored') return 'mano finita';
  if (take !== null) return take.seat === view.you ? 'prendi tu' : `prende ${seatName(view, take.seat)}`;
  if (laying.choice !== null) return 'scegli cosa prendere';
  return turn === view.you ? 'tocca a te: gioca una carta' : `tocca a ${seatStatus(view, turn)}`;
}
