import { paired, PAIRED } from '../game/pairing.ts';
import type { Command } from '../protocol.ts';
import type { AnyTable, AnyView } from '../views.ts';
import { send } from './channel.ts';
import { element, make } from './dom.ts';
import { page } from './page.ts';
import { renew } from './renewing.ts';
import { seatBox, seatStatus } from './seat.ts';

export type Side = 'below' | 'left' | 'across' | 'right';

function stepTo(view: AnyView, seat: number): number {
  const count = view.seats.length;
  return (seat - (view.you ?? 0) + count) % count;
}

export function sideOf(view: AnyView, seat: number): Side {
  const count = view.seats.length;
  const step = stepTo(view, seat);
  if (step === 0) return 'below';
  if (count > 2 && step === 1) return 'left';
  return count > 2 && step === count - 1 ? 'right' : 'across';
}

export function spotOf(view: AnyView, seat: number): string[] {
  const side = sideOf(view, seat);
  const count = view.seats.length;
  if (count <= PAIRED || side !== 'across') return [side];
  return [side, stepTo(view, seat) < count / 2 ? 'early' : 'late'];
}

function fill(id: string, view: AnyView, table: AnyTable, seats: readonly number[]): void {
  renew(element(id, HTMLOListElement), seats.map(index => seatBox(view, table, index)));
}

export function renderPlayers(view: AnyView, table: AnyTable): void {
  const seats = view.seats.map((_, seat) => seat).sort((one, other) => stepTo(view, one) - stepTo(view, other));
  for (const side of ['left', 'across', 'right'] as const) fill(side, view, table, seats.filter(seat => sideOf(view, seat) === side));
  fill('below', view, table, view.you === null ? [0] : []);
  fill('me', view, table, view.you === null ? [] : [view.you]);
}

function action(label: string, command: Command): HTMLButtonElement {
  const button = make('button', 'link quiet small', label);
  button.type = 'button';
  button.addEventListener('click', event => { if (event.detail < 2) send(command); });
  return button;
}

function pairable(view: AnyView, seat: number): boolean {
  return paired(page().game) && view.you !== null && view.seats.length === PAIRED && !['below', 'across'].includes(sideOf(view, seat));
}

function pairs(view: AnyView): string {
  if (view.seats.length !== PAIRED) return '';
  const names = view.seats.map(seat => seat.name);
  return `coppie: ${names.filter((_, seat) => seat % 2 === 0).join(' e ')}, ${names.filter((_, seat) => seat % 2 === 1).join(' e ')}`;
}

export function renderWaiting(view: AnyView): void {
  element('waiting', HTMLOListElement).replaceChildren(...view.seats.map((seat, index) => {
    const item = make('li', seat.online ? '' : 'offline', seatStatus(view, index));
    if (seat.bot && view.you !== null) item.append(' ', action('togli', { type: 'dismiss', name: seat.name }));
    if (pairable(view, index)) item.append(' ', action('in coppia con me', { type: 'partner', name: seat.name }));
    return item;
  }));
  const { game, lengths } = page();
  if (lengths !== null) element('length', HTMLParagraphElement).textContent = view.quick ? lengths.quick : lengths.full;
  if (paired(game)) element('pairs', HTMLParagraphElement).textContent = pairs(view);
}
