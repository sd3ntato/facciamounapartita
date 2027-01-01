import { entry } from '../../game/errors.ts';
import type { TableView } from '../../petrangola/table.ts';
import type { AnyView } from '../../views.ts';
import { listed } from '../listing.ts';
import { ownSeat, rivals, told } from '../review/situation.ts';
import { seatName } from '../seat.ts';
import { tokensOf } from './look.ts';
import { worthName } from './names.ts';
import type { Situation } from '../page.ts';

export function situation(view: AnyView, { hand, knocker, phase, players, plays }: TableView): Situation {
  const mine = entry(players, ownSeat(view), 'player').lives;
  const lives = `${mine === 1 ? 'Ti resta' : 'Ti restano'} ${tokensOf(mine)}, ${listed(rivals(view).map(seat => `a ${seatName(view, seat)} ${String(entry(players, seat, 'player').lives)}`))}.`;
  const own = `In mano hai ${worthName(hand ?? [])}.`;
  if (phase === 'peek') return { asked: 'tieni le tue carte o prendi il monte?', context: told('Hai dato tu le carte, e solo tu vedi il monte prima che si cominci: puoi prenderlo in cambio delle tue tre.', own, lives) };
  if (knocker !== null) return { asked: 'cambi o stai? per cambiare trascina una tua carta su una del monte', context: told(`${seatName(view, knocker)} ha bussato: questo è il tuo ultimo turno, poi si scoprono le carte.`, own, lives) };
  return { asked: 'cambi o bussi? per cambiare trascina una tua carta su una del monte', context: told(plays < players.length ? 'Siamo al primo giro, e nessuno ha ancora bussato.' : 'Nessuno ha ancora bussato.', own, lives) };
}
