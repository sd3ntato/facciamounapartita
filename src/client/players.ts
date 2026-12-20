import type { TableView, View } from '../protocol.ts';
import { element, make } from './dom.ts';

function details(table: TableView, index: number): string {
  const held = table.players[index];
  if (held === undefined) throw new Error(`seat ${String(index)} has no player`);
  if (held.out) return `fuori · ${String(held.score)} punti`;
  return `${String(held.cards)} carte · ${String(held.score)} punti${held.opened ? ' · aperto' : ''}`;
}

export function seatName(view: View, index: number | null): string {
  if (index === null) return 'nessuno';
  const seat = view.seats[index];
  if (seat === undefined) throw new Error(`seat ${String(index)} does not exist`);
  return index === view.you ? `${seat.name} (tu)` : seat.name;
}

export function renderPlayers(view: View, table: TableView): void {
  const playing = table.phase === 'draw' || table.phase === 'play';
  element('players', HTMLOListElement).replaceChildren(...view.seats.map((seat, index) => {
    const item = make('li', '', seatName(view, index));
    item.classList.toggle('turn', playing && index === table.turn);
    item.classList.toggle('out', table.players[index]?.out === true);
    item.classList.toggle('offline', !seat.online);
    item.append(make('span', '', details(table, index)));
    return item;
  }));
}

export function renderWaiting(view: View): void {
  element('waiting', HTMLOListElement).replaceChildren(...view.seats.map((seat, index) =>
    make('li', seat.online ? '' : 'offline', seatName(view, index))));
}
