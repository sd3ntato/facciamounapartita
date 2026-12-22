import type { TableView } from '../views.ts';
import { element } from './dom.ts';
import { draggable } from './drag.ts';
import { face } from './face.ts';
import { settleFrom } from './motion.ts';
import { ordered } from './ordering.ts';
import { keepDrawn, raised } from './raised.ts';
import { remember } from './remember.ts';
import { stagedCards, store } from './store.ts';

const ORDER_LABELS = { suit: 'ordina per valore', rank: 'ordina per seme' } as const;

export function ownCard(id: number, represents: number | null, taken: number | null): HTMLSpanElement {
  const shown = face(id, represents);
  shown.classList.add('own');
  shown.classList.toggle('lifted', store.lifted === id);
  shown.classList.toggle('must', id === taken);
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

export function renderHand(table: TableView): void {
  const staged = new Set(stagedCards());
  const held = ordered(table.hand ?? [], store.order, store.arranged).filter(id => !staged.has(id));
  const hand = element('hand', HTMLElement);
  hand.style.setProperty('--count', String(held.length));
  keepDrawn(held);
  rearrange(hand, held.map(id => raised(ownCard(id, null, table.taken), id)));
  const order = element('order', HTMLButtonElement);
  order.title = ORDER_LABELS[store.order];
  order.setAttribute('aria-label', order.title);
}
