import { moveBubbles } from './bubbles.ts';
import { foldableWith, plainFold } from './folding.ts';

export function fold(button: string, panel: string, shown: boolean): void {
  plainFold(button, panel, shown);
  moveBubbles();
}

export function foldable(button: string, panel: string): void {
  foldableWith(fold, button, panel);
}
