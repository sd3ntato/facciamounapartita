import type { AnyView } from '../views.ts';
import type { Headline } from './ending.ts';
import { listed } from './listing.ts';
import { seatName } from './seat.ts';

export function namesOf(view: AnyView, seats: readonly number[]): string {
  return listed(seats.map(seat => seatName(view, seat)));
}

export function victory(view: AnyView, winners: readonly number[]): string {
  if (winners.length === 0) return 'pari';
  if (winners.some(seat => seat === view.you)) return winners.length === 1 ? 'hai vinto!' : 'avete vinto!';
  return `${winners.length === 1 ? 'ha' : 'hanno'} vinto ${namesOf(view, winners)}`;
}

export function handOver(target: number): Headline {
  return { title: 'mano finita', detail: `si arriva a ${String(target)}` };
}
