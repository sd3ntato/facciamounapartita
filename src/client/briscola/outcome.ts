import type { Outcome } from '../../briscola/score.ts';
import { allied } from '../../briscola/score.ts';
import type { TableView } from '../../briscola/table.ts';
import { entry } from '../../game/errors.ts';
import type { AnyView } from '../../views.ts';
import { element, make, show } from '../dom.ts';
import { listed } from '../listing.ts';
import { rematch } from './rematch.ts';
import { seatName } from '../seat.ts';

function together(view: AnyView, seats: readonly number[]): string {
  return listed(seats.map(seat => seatName(view, seat)));
}

function sides(view: AnyView): number[][] {
  const seats = view.seats.map((_, seat) => seat);
  return seats.map(seat => seats.filter(other => allied(seat, other, seats.length))).filter(([first], seat) => first === seat);
}

function headline(view: AnyView, { winners }: Outcome): string {
  if (winners.length === 0) return 'pari';
  return `${winners.length === 1 ? 'ha' : 'hanno'} vinto ${together(view, winners)}`;
}

export function renderOutcome(view: AnyView, { outcome, ready }: TableView): void {
  show('outcome', outcome !== null);
  if (outcome === null) return;
  element('scores', HTMLOListElement).replaceChildren(...sides(view).map(seats => {
    const item = make('li', '', together(view, seats));
    item.append(make('span', '', `${String(entry(outcome.points, entry(seats, 0, 'side'), 'points'))} punti`));
    return item;
  }));
  element('winner', HTMLParagraphElement).textContent = headline(view, outcome);
  element('next', HTMLButtonElement).textContent = 'rivincita';
  element('rematch', HTMLParagraphElement).textContent = rematch(view, ready);
  show('next', view.you !== null);
  show('support', true);
}
