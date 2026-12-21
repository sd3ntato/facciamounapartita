import type { TableView, View } from '../views.ts';
import { make } from './dom.ts';
import { back } from './face.ts';

function details(table: TableView, index: number): string {
  const held = table.players[index];
  if (held === undefined) throw new Error(`seat ${String(index)} has no player`);
  if (held.out) return `fuori · ${String(held.score)}`;
  return `${String(held.score)} punti${held.opened ? ' · aperto' : ''}`;
}

export function seatName(view: View, index: number | null): string {
  if (index === null) return 'nessuno';
  const seat = view.seats[index];
  if (seat === undefined) throw new Error(`seat ${String(index)} does not exist`);
  return index === view.you ? `${seat.name} (tu)` : seat.name;
}

export function seatStatus(view: View, index: number): string {
  const seat = view.seats[index];
  if (seat === undefined) throw new Error(`seat ${String(index)} does not exist`);
  return seat.online ? seatName(view, index) : `${seatName(view, index)} (assente)`;
}

export function seatBox(view: View, table: TableView, index: number): HTMLLIElement {
  const held = table.players[index];
  const seat = view.seats[index];
  if (held === undefined || seat === undefined) throw new Error(`seat ${String(index)} does not exist`);
  const playing = table.phase === 'draw' || table.phase === 'play';
  const box = make('li', 'seat', '');
  box.dataset.seat = String(index);
  box.classList.toggle('turn', playing && index === table.turn);
  box.classList.toggle('out', held.out);
  box.classList.toggle('offline', !seat.online);
  const tag = make('p', 'tag', '');
  tag.append(make('b', '', seatStatus(view, index)), make('span', '', details(table, index)));
  if (index === view.you) {
    box.append(tag);
    return box;
  }
  const fan = make('div', 'fan', '');
  fan.append(...Array.from({ length: held.cards }, back));
  box.append(fan, tag);
  return box;
}
