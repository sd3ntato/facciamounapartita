import { card } from '../game/cards.ts';
import type { TableView } from '../views.ts';
import { element } from './dom.ts';
import { draggable } from './drag.ts';
import { face } from './face.ts';
import { settleFrom } from './motion.ts';
import { keepDrawn, raised } from './raised.ts';
import { remember } from './remember.ts';
import { type Order, stagedCards, store } from './store.ts';

const JOKERS_LAST = 1000;
const ORDER_LABELS = { suit: 'ordina per valore', rank: 'ordina per seme' } as const;

function weight(id: number, order: Order): number {
  const held = card(id);
  if (held.kind === 'joker') return JOKERS_LAST + id;
  return order === 'suit' ? held.suit * 100 + held.rank : held.rank * 10 + held.suit;
}

export function ownCard(id: number, represents: number | null, taken: number | null): HTMLSpanElement {
  const shown = face(id, represents);
  shown.classList.add('own');
  shown.dataset.card = String(id);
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
  const held = (table.hand ?? []).filter(id => !staged.has(id)).sort((a, b) => weight(a, store.order) - weight(b, store.order) || a - b);
  const hand = element('hand', HTMLElement);
  hand.style.setProperty('--count', String(held.length));
  keepDrawn(held);
  rearrange(hand, held.map(id => raised(ownCard(id, null, table.taken), id)));
  const order = element('order', HTMLButtonElement);
  order.title = ORDER_LABELS[store.order];
  order.setAttribute('aria-label', order.title);
}
