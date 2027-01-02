import { type Better, topOf } from '../../game/betting.ts';
import { entry } from '../../game/errors.ts';
import type { AnyView } from '../../views.ts';
import { ownSeat, rivals, told } from '../review/situation.ts';
import { seatName } from '../seat.ts';
import { namesOf } from '../sides.ts';
import { amountOf } from './chips.ts';
import type { Idle } from './staking.ts';

export function betAsked(players: readonly Readonly<Better>[], idle: Idle): string {
  if (topOf(players) > 0) return 'lasci, vedi o rilanci? per rilanciare tocca una fiche';
  return `${idle === 'checks' ? 'parola o punti' : 'passi o punti'}? per puntare tocca una fiche`;
}

export function bets(view: AnyView, players: readonly Readonly<Better>[]): string {
  const top = topOf(players);
  const out = rivals(view).filter(seat => players[seat]?.standing === 'out');
  const left = out.length === 0 ? null : out.length === 1 ? `Ha lasciato ${namesOf(view, out)}.` : `Hanno lasciato ${namesOf(view, out)}.`;
  if (top === 0) return told(left, 'Nessuno ha ancora puntato.');
  const first = rivals(view).find(seat => players[seat]?.bet === top);
  const owed = top - entry(players, ownSeat(view), 'player').bet;
  if (first === undefined || owed === 0) return told(left, `Le puntate sono pari, a ${amountOf(top)} a testa.`);
  return told(left, `${seatName(view, first)} è a ${amountOf(top)}: per restare ne devi mettere ${String(owed)}.`);
}
