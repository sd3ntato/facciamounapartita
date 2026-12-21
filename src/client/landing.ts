import type { View } from '../views.ts';
import type { Arrival } from './arrival.ts';
import { fly } from './motion.ts';

function shown(selector: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(selector);
  if (found === null) throw new Error(`${selector} is not on the table`);
  return found;
}

export function land({ seat, from, card }: Arrival, view: View): void {
  const landed = seat === view.you ? `#hand [data-card="${String(card)}"]` : `.seats [data-seat="${String(seat)}"] .back:last-child`;
  fly(shown(landed), shown(`#${from} > :first-child`).getBoundingClientRect());
}
