import { entry } from '../game/errors.ts';
import { sidesOf } from '../game/pairing.ts';
import type { AnyView } from '../views.ts';
import { element, make, show } from './dom.ts';
import { rematch } from './rematch.ts';
import { namesOf } from './sides.ts';

export function row(label: string, cells: readonly string[]): HTMLTableRowElement {
  const line = make('tr', '', '');
  const head = make('th', '', label);
  head.scope = 'row';
  line.append(head, ...cells.map(cell => make('td', '', cell)));
  return line;
}

export function renderCounts(view: AnyView, lines: (firsts: readonly number[]) => HTMLTableRowElement[]): void {
  const sides = sidesOf(view.seats.length);
  element('counts', HTMLTableElement).replaceChildren(row('', sides.map(seats => namesOf(view, seats))), ...lines(sides.map(seats => entry(seats, 0, 'side'))));
}

export function renderEnding(view: AnyView, headline: string, over: boolean, ready: readonly number[]): void {
  element('winner', HTMLParagraphElement).textContent = headline;
  element('next', HTMLButtonElement).textContent = over ? 'rivincita' : 'prossima mano';
  element('rematch', HTMLParagraphElement).textContent = over ? rematch(view, ready) : '';
  show('next', view.you !== null);
  show('support', over);
}
