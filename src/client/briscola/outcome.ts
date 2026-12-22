import type { TableView } from '../../briscola/table.ts';
import { entry } from '../../game/errors.ts';
import { sidesOf } from '../../game/pairing.ts';
import type { AnyView } from '../../views.ts';
import { element, make, show } from '../dom.ts';
import { renderEnding } from '../ending.ts';
import { namesOf, victory } from '../sides.ts';

export function renderOutcome(view: AnyView, { outcome, ready }: TableView): void {
  show('outcome', outcome !== null);
  if (outcome === null) return;
  element('scores', HTMLOListElement).replaceChildren(...sidesOf(view.seats.length).map(seats => {
    const item = make('li', '', namesOf(view, seats));
    item.append(make('span', '', `${String(entry(outcome.points, entry(seats, 0, 'side'), 'points'))} punti`));
    return item;
  }));
  renderEnding(view, victory(view, outcome.winners), true, ready);
}
