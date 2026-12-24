import type { AnyView } from '../../views.ts';
import { seatName, seatStatus } from '../seat.ts';
import type { TrickTable } from './tables.ts';

export function note(view: AnyView, { phase, turn, taker }: TrickTable, own: string): string {
  if (phase === 'over') return 'partita finita';
  if (phase === 'scored') return 'mano finita';
  if (taker !== null) return taker === view.you ? 'prendi tu' : `prende ${seatName(view, taker)}`;
  return turn === view.you ? `tocca a te: ${own}` : `tocca a ${seatStatus(view, turn)}`;
}
