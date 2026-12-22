import { element } from './dom.ts';
import { moved, ordered } from './ordering.ts';
import { changed, store } from './store.ts';

function centre(shown: HTMLElement): number {
  const parent = shown.offsetParent;
  if (parent === null) throw new Error('a card of the hand is not on the screen');
  return parent.getBoundingClientRect().left + parent.clientLeft + shown.offsetLeft + shown.offsetWidth / 2;
}

function following(id: number, x: number): number | null {
  const others = [...element('hand', HTMLElement).querySelectorAll<HTMLElement>('.card')].filter(shown => shown.dataset.card !== String(id));
  const next = others.find(shown => centre(shown) > x);
  return next === undefined ? null : Number(next.dataset.card);
}

export function moveInHand(id: number, x: number): void {
  const hand = store.view?.table?.hand ?? [];
  if (!hand.includes(id)) return;
  const now = ordered(hand, store.order, store.arranged);
  const next = moved(now, id, following(id, x));
  if (next.every((held, at) => held === now[at])) return;
  store.arranged = next;
  changed();
}
