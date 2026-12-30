import { type Advice, told } from '../../game/advice.ts';
import { type Better, ceilingOf, topOf } from '../../game/betting.ts';
import { entry } from '../../game/errors.ts';
import type { AnyView } from '../../views.ts';
import { answer } from '../answering.ts';
import { element, show } from '../dom.ts';
import { renderRaises, wireRaises } from './raises.ts';

interface Bets {
  readonly phase: string;
  readonly turn: number;
  readonly players: readonly Readonly<Better>[];
}

type Bet = { readonly type: 'pass' | 'stay' } | { readonly type: 'raise'; readonly by: number };

export function betAdvice(play: Bet, players: Bets['players']): Advice {
  const opened = topOf(players) > 0;
  switch (play.type) {
    case 'pass': return told(opened ? 'lascia' : 'passa', []);
    case 'stay': return told('vedi', []);
    case 'raise': return told(`${opened ? 'rilancia di' : 'punta'} ${String(play.by)}`, []);
  }
}

export function wireBets(): void {
  wireRaises();
  element('see', HTMLButtonElement).addEventListener('click', () => { answer({ type: 'stay' }); });
}

export function renderBets({ you }: AnyView, { phase, turn, players }: Bets): void {
  const asked = phase === 'bet' && you !== null && turn === you;
  show('bets', asked);
  if (!asked) return;
  const top = topOf(players);
  element('fold', HTMLButtonElement).textContent = top === 0 ? 'passo' : 'lascio';
  show('see', top > 0);
  element('see', HTMLButtonElement).textContent = `vedo ${String(top - entry(players, you, 'player').bet)}`;
  renderRaises(ceilingOf(players) - top, top === 0 ? 'punta' : 'rilancia di');
}
