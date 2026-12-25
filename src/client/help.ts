import { wireFeedback } from './opinions.ts';
import { page } from './page.ts';
import { foldable } from './panel.ts';

export function wireHelp(): void {
  foldable('help', 'guide');
  wireFeedback(page().game);
}
