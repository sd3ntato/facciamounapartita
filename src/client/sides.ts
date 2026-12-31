import { bondOf } from '../game/pairing.ts';
import type { AnyView } from '../views.ts';
import { type Final, leading } from './boast.ts';
import type { Headline } from './ending.ts';
import { listed } from './listing.ts';
import { page } from './page.ts';
import { seatName } from './seat.ts';

export function namesOf(view: AnyView, seats: readonly number[]): string {
  return listed(seats.map(seat => seatName(view, seat)));
}

function draw(view: AnyView, points: readonly number[]): string {
  const leaders = leading(points, page().game);
  return leaders.length === points.length ? 'pari' : `pari tra ${namesOf(view, leaders)}`;
}

export function closedBy(view: AnyView, closer: number): string {
  return closer === view.you ? 'hai chiuso!' : `${seatName(view, closer)} ha chiuso`;
}

export function victory(view: AnyView, { winners, points }: Final): string {
  if (winners.length === 0) return points === null ? 'pari' : draw(view, points);
  const { you } = view;
  if (you !== null && winners.includes(you)) {
    const beside = winners.filter(seat => !bondOf(page().game)(you, seat, view.seats.length));
    if (beside.length > 0) return `hai vinto con ${namesOf(view, beside)}`;
    return winners.length === 1 ? 'hai vinto!' : 'avete vinto!';
  }
  return `${winners.length === 1 ? 'ha' : 'hanno'} vinto ${namesOf(view, winners)}`;
}

export function survival(view: AnyView, final: Final): string {
  const { points, winners } = final;
  const out = view.you !== null && points?.[view.you] === 0 && points.some(lives => lives > 0);
  return out && winners.length === 0 ? 'sei fuori' : victory(view, final);
}

export function handOver(detail: string): Headline {
  return { title: 'mano finita', detail };
}
