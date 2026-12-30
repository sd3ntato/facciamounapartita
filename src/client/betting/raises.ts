import { type Raise, RAISES } from '../../stoppa/moves.ts';
import { answer } from '../answering.ts';
import { element, show } from '../dom.ts';

function raiseButton(by: number): HTMLButtonElement {
  return element(`raise-${String(by)}`, HTMLButtonElement);
}

export function wireAmounts(chosen: (amount: Raise) => void): void {
  for (const amount of RAISES) raiseButton(amount).addEventListener('click', () => { chosen(amount); });
}

export function wireRaises(): void {
  element('fold', HTMLButtonElement).addEventListener('click', () => { answer({ type: 'pass' }); });
  wireAmounts(by => { answer({ type: 'raise', by }); });
}

export function renderRaises(room: number, verb: string): void {
  element('raising', HTMLElement).textContent = verb;
  show('raising', room > 0);
  for (const by of RAISES) {
    const button = raiseButton(by);
    button.hidden = by > room;
    button.setAttribute('aria-label', `${verb} ${String(by)}`);
  }
}
