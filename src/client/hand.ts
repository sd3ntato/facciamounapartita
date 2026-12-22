import { inOrder } from './arranging.ts';
import { element } from './dom.ts';
import { draggable } from './drag.ts';
import { face } from './face.ts';
import { keepDrawn, raised } from './raised.ts';
import { rearrange } from './rearranging.ts';
import { store } from './store.ts';

const ORDER_LABELS = { suit: 'ordina per valore', rank: 'ordina per seme' } as const;

const ROW = 7;

export function columnsOf(cards: number): number {
  return cards <= ROW ? Math.max(cards, 1) : Math.ceil(cards / 2);
}

export function own(shown: HTMLSpanElement, id: number): HTMLSpanElement {
  shown.classList.add('own');
  shown.classList.toggle('lifted', store.lifted === id);
  draggable(shown, id);
  return shown;
}

export function renderHand(cards: readonly number[], gone: readonly number[], must: number | null): void {
  const held = inOrder(cards).filter(id => !gone.includes(id));
  const hand = element('hand', HTMLElement);
  hand.style.setProperty('--count', String(held.length));
  hand.style.setProperty('--columns', String(columnsOf(held.length)));
  keepDrawn(held);
  rearrange(hand, held.map(id => {
    const shown = raised(own(face(id), id), id);
    shown.classList.toggle('must', id === must);
    return shown;
  }));
  const order = element('order', HTMLButtonElement);
  order.title = ORDER_LABELS[store.order];
  order.setAttribute('aria-label', order.title);
}
