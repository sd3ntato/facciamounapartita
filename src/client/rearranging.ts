import { settleFrom } from './motion.ts';
import { remember } from './remember.ts';
import { renew } from './renewing.ts';

export function rearrange(place: HTMLElement, cards: readonly HTMLElement[]): void {
  const before = remember(place, '.card', 'card');
  for (const shown of renew(place, cards)) {
    const from = before.get(shown.dataset.card ?? '');
    if (from !== undefined) settleFrom(shown, from);
  }
}
