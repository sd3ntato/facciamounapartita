import { entry } from '../../game/errors.ts';
import type { TableView } from '../../petrangola/table.ts';
import type { AnyView } from '../../views.ts';
import { listed } from '../listing.ts';
import { ownSeat, rivals, told } from '../review/situation.ts';
import { seatName } from '../seat.ts';
import { tokensOf } from './look.ts';
import { worthName } from './names.ts';

export function situation(view: AnyView, { hand, knocker, phase, players, plays }: TableView): string {
  const mine = entry(players, ownSeat(view), 'player').lives;
  const lives = `${mine === 1 ? 'Ti resta' : 'Ti restano'} ${tokensOf(mine)}, ${listed(rivals(view).map(seat => `a ${seatName(view, seat)} ${String(entry(players, seat, 'player').lives)}`))}.`;
  const own = `In mano hai ${worthName(hand ?? [])}.`;
  if (phase === 'peek') return told('Hai dato tu le carte, e solo tu vedi il monte prima che si cominci: puoi prenderlo in cambio delle tue tre.', own, lives);
  if (knocker !== null) return told(`${seatName(view, knocker)} ha bussato: questo è il tuo ultimo turno, poi si scoprono le carte.`, own, lives);
  return told(plays < players.length ? 'Siamo al primo giro, e nessuno ha ancora bussato.' : 'Nessuno ha ancora bussato.', own, lives);
}
