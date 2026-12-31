import { wireFeedback } from './opinions.ts';
import { page } from './page.ts';
import { foldable } from './panel.ts';

export function wireHelp(): void {
  foldable('help', 'guide');
  wireFeedback(page().game);
}

export function fitHelp(seats: number): void {
  for (const line of document.querySelectorAll<HTMLElement>('#guide [data-seats]')) line.hidden = line.dataset.seats?.split(' ').includes(String(seats)) !== true;
}
