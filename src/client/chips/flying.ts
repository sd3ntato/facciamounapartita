import { glide } from '../glide.ts';
import { shift, still } from '../motion.ts';
import { offset } from '../offset.ts';

const FLIGHT = 380;
const APART = 35;
const MOST_FLYING = 24;
const AWAY = 90;

export interface Coin {
  readonly image: HTMLImageElement;
  readonly kind: number;
  readonly box: DOMRect;
}

export function coinsIn(place: HTMLElement): Coin[] {
  return [...place.querySelectorAll<HTMLImageElement>('.stack img')].map(image => ({ image, kind: Number(image.closest<HTMLElement>('.pile')?.dataset.kind), box: image.getBoundingClientRect() }));
}

export function outside(): DOMRect {
  return new DOMRect(innerWidth / 2 - AWAY / 4, -AWAY, AWAY / 2, AWAY / 2);
}

export function land(pile: HTMLElement, from: DOMRect): void {
  const coin = pile.querySelector<HTMLElement>('.stack img:last-child');
  const start = coin === null ? null : offset(coin, from);
  if (coin !== null && start !== null) shift(coin, start, FLIGHT, 'ease-out', 'chip');
}

export function sweep(coins: readonly Coin[], landing: (kind: number) => DOMRect): void {
  if (still()) return;
  coins.slice(0, MOST_FLYING).forEach(({ image, kind, box }, order) => {
    glide(image, box, landing(kind), box.width, FLIGHT + order * APART);
  });
}
