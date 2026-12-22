import type { TableView } from '../../briscola/table.ts';
import type { AnyView } from '../../views.ts';
import { seatName, seatStatus } from '../seat.ts';

function closing(view: AnyView, ready: readonly number[]): string {
  if (ready.length === 0) return 'partita finita';
  if (view.you === null || ready.includes(view.you)) {
    const missing = view.seats.flatMap((seat, index) => (seat.bot || !seat.online || ready.includes(index) ? [] : [seat.name]));
    return missing.length === 0 ? 'partita finita' : `rivincita: manca ${missing.join(' e ')}`;
  }
  const asking = ready.map(seat => seatName(view, seat));
  return `${asking.join(' e ')} ${asking.length === 1 ? 'vuole' : 'vogliono'} la rivincita`;
}

export function note(view: AnyView, { phase, turn, taker, ready }: TableView): string {
  if (phase === 'over') return closing(view, ready);
  if (taker !== null) return taker === view.you ? 'prendi tu' : `prende ${seatName(view, taker)}`;
  return turn === view.you ? 'tocca a te: gioca una carta' : `tocca a ${seatStatus(view, turn)}`;
}
