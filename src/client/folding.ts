import { dismissible } from './dismissing.ts';
import { element, show } from './dom.ts';

export type Fold = (button: string, panel: string, shown: boolean) => void;

export const plainFold: Fold = (button, panel, shown) => {
  show(panel, shown);
  element(button, HTMLButtonElement).setAttribute('aria-expanded', String(shown));
};

export function foldableWith(fold: Fold, button: string, panel: string): void {
  const open = (): boolean => !element(panel, HTMLElement).hidden;
  element(button, HTMLButtonElement).addEventListener('click', () => { fold(button, panel, !open()); });
  dismissible(open, `#${panel}, #${button}`, () => { fold(button, panel, false); });
}
