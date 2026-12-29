import { entry } from '../../game/errors.ts';
import { ceilingOf, topOf } from '../../stoppa/betting.ts';
import type { TableView } from '../../stoppa/table.ts';
import type { AnyView } from '../../views.ts';
import { answer } from '../answering.ts';
import { renderRaises, wireRaises } from '../betting/raises.ts';
import { element, show } from '../dom.ts';

export function wireBets(): void {
  wireRaises();
  element('see', HTMLButtonElement).addEventListener('click', () => { answer({ type: 'stay' }); });
}

export function renderBets({ you }: AnyView, { phase, turn, players }: TableView): void {
  const asked = phase === 'bet' && you !== null && turn === you;
  show('bets', asked);
  if (!asked) return;
  const top = topOf(players);
  element('fold', HTMLButtonElement).textContent = top === 0 ? 'passo' : 'lascio';
  show('see', top > 0);
  element('see', HTMLButtonElement).textContent = `vedo ${String(top - entry(players, you, 'player').bet)}`;
  renderRaises(ceilingOf(players) - top, top === 0 ? 'punta' : 'rilancia di');
}
