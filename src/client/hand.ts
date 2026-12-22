import { inOrder } from './arranging.ts';
import { element } from './dom.ts';
import { draggable } from './drag.ts';
import { face } from './face.ts';
import { settleFrom } from './motion.ts';
import { keepDrawn, raised } from './raised.ts';
import { remember } from './remember.ts';
import { store } from './store.ts';

const ORDER_LABELS = { suit: 'ordina per valore', rank: 'ordina per seme' } as const;

export function own(shown: HTMLSpanElement, id: number): HTMLSpanElement {
  shown.classList.add('own');
  shown.classList.toggle('lifted', store.lifted === id);
  draggable(shown, id);
  return shown;
}

function rearrange(hand: HTMLElement, cards: readonly HTMLElement[]): void {
  const before = remember(hand, '.card', 'card');
  hand.replaceChildren(...cards);
  for (const shown of cards) {
    const from = before.get(shown.dataset.card ?? '');
    if (from !== undefined) settleFrom(shown, from);
  }
}

export function renderHand(cards: readonly number[], gone: readonly number[], must: number | null): void {
  const held = inOrder(cards).filter(id => !gone.includes(id));
  const hand = element('hand', HTMLElement);
  hand.style.setProperty('--count', String(held.length));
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
