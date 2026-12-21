import { card } from '../game/cards.ts';
import type { TableView } from '../views.ts';
import { element } from './dom.ts';
import { draggable } from './drag.ts';
import { face } from './face.ts';
import { nudge } from './motion.ts';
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

function handCard(id: number, taken: number | null): HTMLSpanElement {
  const shown = ownCard(id, null, taken);
  if (id !== store.drawn) return shown;
  shown.classList.add('drawn');
  shown.addEventListener('pointerleave', () => {
    store.drawn = null;
    shown.classList.remove('drawn');
  });
  return shown;
}

function rearrange(hand: HTMLElement, cards: readonly HTMLElement[]): void {
  const before = new Map([...hand.querySelectorAll<HTMLElement>('.card')].map(old => [old.dataset.card, old.getBoundingClientRect().left]));
  hand.replaceChildren(...cards);
  for (const shown of cards) {
    const left = before.get(shown.dataset.card);
    if (left !== undefined) nudge(shown, left);
  }
}

export function renderHand(table: TableView): void {
  const staged = new Set(stagedCards());
  const held = (table.hand ?? []).filter(id => !staged.has(id)).sort((a, b) => weight(a, store.order) - weight(b, store.order) || a - b);
  const hand = element('hand', HTMLElement);
  hand.style.setProperty('--count', String(held.length));
  if (store.drawn !== null && !held.includes(store.drawn)) store.drawn = null;
  rearrange(hand, held.map(id => handCard(id, table.taken)));
  const order = element('order', HTMLButtonElement);
  order.title = ORDER_LABELS[store.order];
  order.setAttribute('aria-label', order.title);
}
