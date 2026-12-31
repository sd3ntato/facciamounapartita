import { entry } from '../game/errors.ts';
import type { AnyTable, AnyView } from '../views.ts';
import { make } from './dom.ts';
import { back, face } from './face.ts';
import { page } from './page.ts';
import { wonPile } from './won.ts';
import { worded } from './wording.ts';

export function seatName(view: AnyView, index: number): string {
  const seat = entry(view.seats, index, 'seat');
  return index === view.you ? `${seat.name} (tu)` : worded(seat.name);
}

export function seatStatus(view: AnyView, index: number): string {
  return entry(view.seats, index, 'seat').online ? seatName(view, index) : `${seatName(view, index)} (assente)`;
}

function told(view: AnyView, index: number, detail: string): string {
  const marked = view.daily !== null && (index === view.you) === view.seats.length > 2;
  return marked ? `${detail} · sfida del giorno` : detail;
}

export function seatBox(view: AnyView, table: AnyTable, index: number): HTMLLIElement {
  const { turn, places } = page().look(table);
  const { cards, detail, out, won, swept, shown } = entry(places, index, 'player');
  const seat = entry(view.seats, index, 'seat');
  const box = make('li', 'seat', '');
  box.dataset.seat = String(index);
  box.classList.toggle('turn', index === turn);
  box.classList.toggle('out', out);
  box.classList.toggle('offline', !seat.online);
  const tag = make('p', 'tag', '');
  tag.append(make('b', '', seatName(view, index)), make('span', '', [seat.online ? '' : 'assente', told(view, index, detail)].filter(text => text !== '').join(' · ')));
  if (index === view.you) {
    box.append(tag);
    return box;
  }
  const fan = make('div', 'fan', '');
  fan.append(...shown.map(face), ...Array.from({ length: cards - shown.length }, back));
  box.append(fan, tag, ...wonPile(index, won, swept));
  return box;
}
