import { element } from './dom.ts';
import { foldableWith, plainFold } from './folding.ts';

const BUTTON = 'help';
const PANEL = 'guide';

export function foldGuide(): void {
  foldableWith(plainFold, BUTTON, PANEL);
  element('guided', HTMLButtonElement).addEventListener('click', () => { plainFold(BUTTON, PANEL, false); });
}

export function wireGuide(name: string): void {
  const key = `${name}-guided`;
  foldGuide();
  if (localStorage.getItem(key) !== null) return;
  plainFold(BUTTON, PANEL, true);
  localStorage.setItem(key, 'yes');
}
