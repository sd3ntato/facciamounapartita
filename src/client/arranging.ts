import { element } from './dom.ts';
import { ordered, type Slot, towards } from './ordering.ts';
import { page } from './page.ts';
import { changed, shownTable, store } from './store.ts';

export function inOrder(hand: readonly number[]): number[] {
  return ordered(hand, id => page().weight(id, store.order), store.arranged);
}

function placed(shown: HTMLElement): Slot {
  const parent = shown.offsetParent;
  if (parent === null) throw new Error('a card of the hand is not on the screen');
  const { left, top } = parent.getBoundingClientRect();
  return {
    id: Number(shown.dataset.card),
    x: left + parent.clientLeft + shown.offsetLeft + shown.offsetWidth / 2,
    y: top + parent.clientTop + shown.offsetTop + shown.offsetHeight / 2,
  };
}

export function arrangeAs(order: number[] | null): void {
  if (store.arranged === order) return;
  store.arranged = order;
  changed();
}

export function moveInHand(id: number, x: number, y: number): void {
  const hand = shownTable()?.hand ?? [];
  if (!hand.includes(id)) return;
  const slots = [...element('hand', HTMLElement).querySelectorAll<HTMLElement>('.card')].map(placed);
  const now = inOrder(hand);
  const next = towards(now, id, slots, x, y);
  if (next.every((held, at) => held === now[at])) return;
  arrangeAs(next);
}
