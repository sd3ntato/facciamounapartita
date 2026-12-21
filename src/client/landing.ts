import type { View } from '../views.ts';
import type { Arrival } from './arrival.ts';
import { element } from './dom.ts';
import { launch } from './motion.ts';

export function land({ seat, from, card }: Arrival, view: View): void {
  const landed = seat === view.you ? `#hand [data-card="${String(card)}"]` : `.seats [data-seat="${String(seat)}"] .back:last-child`;
  const source = element(from, HTMLElement).firstElementChild;
  if (source === null) throw new Error(`the ${from} shows no card`);
  launch(landed, source.getBoundingClientRect());
}
