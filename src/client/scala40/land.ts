import { fanOf, measured } from '../landing.ts';
import { launch } from '../motion.ts';
import type { Arrival } from './arrival.ts';

export function land({ seat, from, card }: Arrival, you: number | null): void {
  launch(seat === you ? `#hand [data-card="${String(card)}"]` : fanOf(seat), measured(`#${from} > :first-child`), 0);
}
