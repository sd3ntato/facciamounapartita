import type { AnyTable, AnyView } from '../views.ts';
import { send } from './channel.ts';
import { element, make } from './dom.ts';
import { seatBox, seatStatus } from './seat.ts';

function around(view: AnyView): number[] {
  const count = view.seats.length;
  const from = view.you ?? 0;
  return Array.from({ length: count - 1 }, (_, step) => (from + step + 1) % count);
}

function fill(id: string, view: AnyView, table: AnyTable, seats: readonly number[]): void {
  element(id, HTMLOListElement).replaceChildren(...seats.map(index => seatBox(view, table, index)));
}

export function renderPlayers(view: AnyView, table: AnyTable): void {
  const others = around(view);
  const sides = others.length > 1;
  fill('left', view, table, sides ? others.slice(0, 1) : []);
  fill('across', view, table, sides ? others.slice(1, -1) : others);
  fill('right', view, table, sides ? others.slice(-1) : []);
  fill('below', view, table, view.you === null ? [0] : []);
  fill('me', view, table, view.you === null ? [] : [view.you]);
}

function dismissal(name: string): HTMLButtonElement {
  const button = make('button', 'link quiet small', 'togli');
  button.type = 'button';
  button.addEventListener('click', event => { if (event.detail < 2) send({ type: 'dismiss', name }); });
  return button;
}

export function renderWaiting(view: AnyView): void {
  element('waiting', HTMLOListElement).replaceChildren(...view.seats.map((seat, index) => {
    const item = make('li', seat.online ? '' : 'offline', seatStatus(view, index));
    if (seat.bot && view.you !== null) item.append(' ', dismissal(seat.name));
    return item;
  }));
}
