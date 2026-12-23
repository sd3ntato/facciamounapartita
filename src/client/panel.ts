import { moveBubbles } from './bubbles.ts';
import { dismissible } from './dismissing.ts';
import { element, show } from './dom.ts';

export function fold(button: string, panel: string, shown: boolean): void {
  show(panel, shown);
  element(button, HTMLButtonElement).setAttribute('aria-expanded', String(shown));
  moveBubbles();
}

export function foldable(button: string, panel: string): void {
  const open = (): boolean => !element(panel, HTMLElement).hidden;
  element(button, HTMLButtonElement).addEventListener('click', () => { fold(button, panel, !open()); });
  dismissible(open, `#${panel}, #${button}`, () => { fold(button, panel, false); });
}
