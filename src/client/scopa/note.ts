import type { Call } from '../../scopa/state.ts';
import type { TableView } from '../../scopa/table.ts';
import type { AnyView } from '../../views.ts';
import { seatName, seatStatus } from '../seat.ts';
import { laying } from '../taking/laying.ts';
import { sweepsOf } from './look.ts';

const FOR_LOW = 3;

export function callName({ sweeps }: Call): string {
  return sweeps === FOR_LOW ? 'buona da tre' : 'buona da dieci';
}

function called(view: AnyView, call: Call): string {
  return `${call.seat === view.you ? 'hai' : `${seatName(view, call.seat)} ha`} la ${callName(call)}: ${sweepsOf(call.sweeps)}`;
}

export function note(view: AnyView, { call, phase, turn, take }: TableView): string {
  if (phase === 'over') return 'partita finita';
  if (phase === 'scored') return 'mano finita';
  if (call !== null) return called(view, call);
  if (take !== null) return take.seat === view.you ? 'prendi tu' : `prende ${seatName(view, take.seat)}`;
  if (laying.choice !== null) return 'scegli cosa prendere';
  return turn === view.you ? 'tocca a te: gioca una carta' : `tocca a ${seatStatus(view, turn)}`;
}
