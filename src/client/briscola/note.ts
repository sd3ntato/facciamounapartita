import type { TableView } from '../../briscola/table.ts';
import type { AnyView } from '../../views.ts';
import { seatName, seatStatus } from '../seat.ts';

export function note(view: AnyView, { phase, turn, taker }: TableView): string {
  if (phase === 'over') return 'partita finita';
  if (taker !== null) return taker === view.you ? 'prendi tu' : `prende ${seatName(view, taker)}`;
  return turn === view.you ? 'tocca a te: gioca una carta' : `tocca a ${seatStatus(view, turn)}`;
}
