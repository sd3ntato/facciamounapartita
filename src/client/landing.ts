import type { View } from '../views.ts';
import type { Arrival } from './arrival.ts';
import { element } from './dom.ts';
import { launch } from './motion.ts';

export function fanOf(seat: number): string {
  return `.seats [data-seat="${String(seat)}"] .back:last-child`;
}

export function measured(selector: string): DOMRect {
  const found = document.querySelector(selector);
  if (found === null) throw new Error(`${selector} is not on the table`);
  return found.getBoundingClientRect();
}

export function land({ seat, from, card }: Arrival, view: View): void {
  const landed = seat === view.you ? `#hand [data-card="${String(card)}"]` : fanOf(seat);
  const source = element(from, HTMLElement).firstElementChild;
  if (source === null) throw new Error(`the ${from} shows no card`);
  launch(landed, source.getBoundingClientRect(), 0);
}
