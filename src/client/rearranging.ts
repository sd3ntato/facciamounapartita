import { settleFrom } from './motion.ts';
import { remember } from './remember.ts';

export function rearrange(place: HTMLElement, cards: readonly HTMLElement[]): void {
  const before = remember(place, '.card', 'card');
  place.replaceChildren(...cards);
  for (const shown of cards) {
    const from = before.get(shown.dataset.card ?? '');
    if (from !== undefined) settleFrom(shown, from);
  }
}
