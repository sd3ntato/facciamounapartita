import { element } from './dom.ts';
import { moved, ordered } from './ordering.ts';
import { page } from './page.ts';
import { changed, shownTable, store } from './store.ts';

export function inOrder(hand: readonly number[]): number[] {
  return ordered(hand, id => page().weight(id, store.order), store.arranged);
}

interface Lying {
  readonly id: number;
  readonly centre: number;
  readonly top: number;
  readonly bottom: number;
}

function lying(shown: HTMLElement): Lying {
  const parent = shown.offsetParent;
  if (parent === null) throw new Error('a card of the hand is not on the screen');
  const { left, top } = parent.getBoundingClientRect();
  const start = top + parent.clientTop + shown.offsetTop;
  return { id: Number(shown.dataset.card), centre: left + parent.clientLeft + shown.offsetLeft + shown.offsetWidth / 2, top: start, bottom: start + shown.offsetHeight };
}

function following(id: number, x: number, y: number): number | null {
  const others = [...element('hand', HTMLElement).querySelectorAll<HTMLElement>('.card')].map(lying).filter(card => card.id !== id);
  const row = others.reduce<Lying | null>((near, card) => (near === null || Math.abs((card.top + card.bottom) / 2 - y) < Math.abs((near.top + near.bottom) / 2 - y) ? card : near), null);
  if (row === null) return null;
  return others.find(({ centre, top }) => top > row.top || (top === row.top && centre > x))?.id ?? null;
}

export function arrangeAs(order: number[] | null): void {
  if (store.arranged === order) return;
  store.arranged = order;
  changed();
}

export function moveInHand(id: number, x: number, y: number): void {
  const hand = shownTable()?.hand ?? [];
  if (!hand.includes(id)) return;
  const now = inOrder(hand);
  const next = moved(now, id, following(id, x, y));
  if (next.every((held, at) => held === now[at])) return;
  arrangeAs(next);
}
