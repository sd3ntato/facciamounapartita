import { element } from './dom.ts';
import { moved, ordered } from './ordering.ts';
import { page } from './page.ts';
import { changed, shownTable, store } from './store.ts';

export function inOrder(hand: readonly number[]): number[] {
  return ordered(hand, id => page().weight(id, store.order), store.arranged);
}

function centre(shown: HTMLElement): number {
  const parent = shown.offsetParent;
  if (parent === null) throw new Error('a card of the hand is not on the screen');
  return parent.getBoundingClientRect().left + parent.clientLeft + shown.offsetLeft + shown.offsetWidth / 2;
}

function following(group: readonly number[], x: number): number | null {
  const others = [...element('hand', HTMLElement).querySelectorAll<HTMLElement>('.card')].filter(shown => !group.includes(Number(shown.dataset.card)));
  const next = others.find(shown => centre(shown) > x);
  return next === undefined ? null : Number(next.dataset.card);
}

export function arrangeAs(order: number[] | null): void {
  if (store.arranged === order) return;
  store.arranged = order;
  changed();
}

export function moveInHand(group: readonly number[], x: number): void {
  const hand = shownTable()?.hand ?? [];
  if (!group.every(id => hand.includes(id))) return;
  const now = inOrder(hand);
  const next = moved(now, group, following(group, x));
  if (next.every((held, at) => held === now[at])) return;
  arrangeAs(next);
}
