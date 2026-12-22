import type { AnyView, SeatView } from '../../views.ts';
import { listed } from '../listing.ts';

export function rematch({ seats, you }: AnyView, ready: readonly number[]): string {
  if (ready.length === 0) return '';
  const namesOf = (chosen: (seat: number, held: SeatView) => boolean): string[] => seats.filter((held, seat) => chosen(seat, held)).map(({ name }) => name);
  if (you !== null && !ready.includes(you)) {
    const asking = namesOf(seat => ready.includes(seat));
    return `${listed(asking)} ${asking.length === 1 ? 'vuole' : 'vogliono'} la rivincita`;
  }
  const missing = namesOf((seat, { bot, online }) => !bot && online && !ready.includes(seat));
  if (missing.length > 0) return `${missing.length === 1 ? 'manca' : 'mancano'} ${listed(missing)}`;
  const gone = namesOf((seat, { online }) => !online && !ready.includes(seat));
  if (gone.length === 0 || you === null) return '';
  return `${listed(gone)} non ${gone.length === 1 ? "c'è" : 'ci sono'} più, premi rivincita per tornare in sala`;
}
