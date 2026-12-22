import { entry } from '../../game/errors.ts';
import { sidesOf } from '../../game/pairing.ts';
import { TARGET } from '../../scopa/score.ts';
import type { Count } from '../../scopa/state.ts';
import type { TableView } from '../../scopa/table.ts';
import type { AnyView } from '../../views.ts';
import { element, make, show } from '../dom.ts';
import { rematch } from '../rematch.ts';
import { namesOf, victory } from '../sides.ts';

function row(label: string, cells: readonly string[]): HTMLTableRowElement {
  const line = make('tr', '', '');
  const head = make('th', '', label);
  head.scope = 'row';
  line.append(head, ...cells.map(cell => make('td', '', cell)));
  return line;
}

function best(values: readonly number[]): string[] {
  const top = Math.max(...values);
  const alone = values.filter(value => value === top).length === 1;
  return values.map(value => (alone && value === top ? `${String(value)} ✓` : String(value)));
}

function lines(counts: readonly Count[], totals: readonly number[]): HTMLTableRowElement[] {
  return [
    row('carte', best(counts.map(({ cards }) => cards))),
    row('denari', best(counts.map(({ coins }) => coins))),
    row('settebello', counts.map(({ settebello }) => (settebello ? '✓' : ''))),
    row('primiera', best(counts.map(({ primiera }) => primiera ?? 0))),
    row('scope', counts.map(({ sweeps }) => String(sweeps))),
    row('punti', counts.map(({ points }) => `+${String(points)}`)),
    row('totale', totals.map(String)),
  ];
}

export function renderOutcome(view: AnyView, { outcome, phase, players, ready }: TableView): void {
  show('outcome', outcome !== null);
  if (outcome === null) return;
  const sides = sidesOf(view.seats.length);
  const firsts = sides.map(seats => entry(seats, 0, 'side'));
  const over = phase === 'over';
  element('counts', HTMLTableElement).replaceChildren(
    row('', sides.map(seats => namesOf(view, seats))),
    ...lines(firsts.map(seat => entry(outcome.counts, seat, 'count')), firsts.map(seat => entry(players, seat, 'player').score)),
  );
  element('winner', HTMLParagraphElement).textContent = over ? victory(view, outcome.winners) : `si arriva a ${String(TARGET)}`;
  element('next', HTMLButtonElement).textContent = over ? 'rivincita' : 'prossima mano';
  element('rematch', HTMLParagraphElement).textContent = over ? rematch(view, ready) : '';
  show('next', view.you !== null);
  show('support', over);
}
