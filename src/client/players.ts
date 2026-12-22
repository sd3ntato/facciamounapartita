import { MAX_SEATS } from '../game/room.ts';
import type { AnyTable, AnyView } from '../views.ts';
import { send } from './channel.ts';
import { element, make } from './dom.ts';
import { page } from './page.ts';
import { seatBox, seatStatus } from './seat.ts';

export type Side = 'below' | 'left' | 'across' | 'right';

export function sideOf(view: AnyView, seat: number): Side {
  const count = view.seats.length;
  const step = (seat - (view.you ?? 0) + count) % count;
  if (step === 0) return 'below';
  if (count > 2 && step === 1) return 'left';
  return count > 2 && step === count - 1 ? 'right' : 'across';
}

function fill(id: string, view: AnyView, table: AnyTable, seats: readonly number[]): void {
  element(id, HTMLOListElement).replaceChildren(...seats.map(index => seatBox(view, table, index)));
}

export function renderPlayers(view: AnyView, table: AnyTable): void {
  const seats = view.seats.map((_, seat) => seat);
  for (const side of ['left', 'across', 'right'] as const) fill(side, view, table, seats.filter(seat => sideOf(view, seat) === side));
  fill('below', view, table, view.you === null ? [0] : []);
  fill('me', view, table, view.you === null ? [] : [view.you]);
}

function dismissal(name: string): HTMLButtonElement {
  const button = make('button', 'link quiet small', 'togli');
  button.type = 'button';
  button.addEventListener('click', event => { if (event.detail < 2) send({ type: 'dismiss', name }); });
  return button;
}

function pairing(name: string): HTMLButtonElement {
  const button = make('button', 'link quiet small', 'in coppia con me');
  button.type = 'button';
  button.addEventListener('click', () => { send({ type: 'partner', name }); });
  return button;
}

function pairable(view: AnyView, seat: number): boolean {
  return page().paired && view.you !== null && view.seats.length === MAX_SEATS && !['below', 'across'].includes(sideOf(view, seat));
}

function pairs(view: AnyView): string {
  if (view.seats.length !== MAX_SEATS) return '';
  const names = view.seats.map(seat => seat.name);
  return `coppie: ${names.filter((_, seat) => seat % 2 === 0).join(' e ')}, ${names.filter((_, seat) => seat % 2 === 1).join(' e ')}`;
}

export function renderWaiting(view: AnyView): void {
  element('waiting', HTMLOListElement).replaceChildren(...view.seats.map((seat, index) => {
    const item = make('li', seat.online ? '' : 'offline', seatStatus(view, index));
    if (seat.bot && view.you !== null) item.append(' ', dismissal(seat.name));
    if (pairable(view, index)) item.append(' ', pairing(seat.name));
    return item;
  }));
  if (page().paired) element('pairs', HTMLParagraphElement).textContent = pairs(view);
}
