import { card } from '../game/cards.ts';
import { makeMeld } from '../game/combine.ts';
import { meldPoints, represented } from '../game/meld.ts';
import type { TableView } from '../protocol.ts';
import { element, make } from './dom.ts';
import { face } from './face.ts';
import { toggle, unstage } from './intents.ts';
import { type Order, store } from './store.ts';

const JOKERS_LAST = 1000;

function weight(id: number, order: Order): number {
  const held = card(id);
  if (held.kind === 'joker') return JOKERS_LAST + id;
  return order === 'suit' ? held.suit * 100 + held.rank : held.rank * 10 + held.suit;
}

function group(ids: readonly number[], index: number): HTMLButtonElement {
  const laid = makeMeld(ids);
  const box = make('button', 'group', '');
  box.type = 'button';
  const row = make('div', '', '');
  row.append(...(laid === null ? ids.map(id => face('span', id, null)) : laid.cards.map((id, at) => face('span', id, represented(laid, at)))));
  box.append(row, make('span', '', laid === null ? 'non valida' : `${String(meldPoints(laid))} punti`));
  box.addEventListener('click', () => { unstage(index); });
  return box;
}

export function renderHand(table: TableView): void {
  const staged = new Set(store.staged.flat());
  const held = (table.hand ?? []).filter(id => !staged.has(id)).sort((a, b) => weight(a, store.order) - weight(b, store.order) || a - b);
  const hand = element('hand', HTMLElement);
  hand.style.setProperty('--count', String(held.length));
  hand.replaceChildren(...held.map(id => {
    const shown = face('button', id, null);
    shown.type = 'button';
    shown.classList.toggle('selected', store.selected.has(id));
    shown.classList.toggle('must', id === table.taken);
    shown.addEventListener('click', () => { toggle(id); });
    return shown;
  }));
  element('staged', HTMLElement).replaceChildren(...store.staged.map(group));
}
