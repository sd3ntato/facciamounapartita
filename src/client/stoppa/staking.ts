import { entry } from '../../game/errors.ts';
import { ceilingOf, topOf } from '../../stoppa/betting.ts';
import { RAISES } from '../../stoppa/moves.ts';
import type { TableView } from '../../stoppa/table.ts';
import type { AnyView } from '../../views.ts';
import { answer } from '../answering.ts';
import { element, show } from '../dom.ts';

function raiseButton(by: number): HTMLButtonElement {
  return element(`raise-${String(by)}`, HTMLButtonElement);
}

export function wireBets(): void {
  element('fold', HTMLButtonElement).addEventListener('click', () => { answer({ type: 'pass' }); });
  element('see', HTMLButtonElement).addEventListener('click', () => { answer({ type: 'stay' }); });
  for (const by of RAISES) raiseButton(by).addEventListener('click', () => { answer({ type: 'raise', by }); });
}

export function renderBets({ you }: AnyView, { phase, turn, players }: TableView): void {
  const asked = phase === 'bet' && you !== null && turn === you;
  show('bets', asked);
  if (!asked) return;
  const top = topOf(players);
  const own = entry(players, you, 'player').bet;
  const room = ceilingOf(players) - top;
  element('fold', HTMLButtonElement).textContent = top === 0 ? 'passo' : 'lascio';
  show('see', top > 0);
  element('see', HTMLButtonElement).textContent = `vedo ${String(top - own)}`;
  element('raising', HTMLElement).textContent = top === 0 ? 'punta' : 'rilancia di';
  show('raising', room > 0);
  for (const by of RAISES) {
    const button = raiseButton(by);
    button.hidden = by > room;
    button.setAttribute('aria-label', `${top === 0 ? 'punta' : 'rilancia di'} ${String(by)}`);
  }
}
