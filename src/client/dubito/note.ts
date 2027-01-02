import type { TableView } from '../../dubito/table.ts';
import type { AnyView } from '../../views.ts';
import { seatName, seatStatus } from '../seat.ts';
import { rankName } from './names.ts';

export function theRanks(rank: number): string {
  return `${rank === 1 || rank === 8 ? 'gli' : rank === 12 ? 'le' : 'i'} ${rankName(rank, 2)}`;
}

function told(view: AnyView, { claim, doubt }: TableView): string {
  if (claim === null || doubt === null) throw new Error('nothing has been doubted');
  const own = claim.seat === view.you;
  const player = seatName(view, claim.seat);
  const last = claim.count === 1;
  if (doubt.seat === null) return doubt.honest ? (last ? 'l’ultima era vera' : 'le ultime erano vere') : `${last ? 'l’ultima era falsa' : 'le ultime erano false'}: ${own ? 'prendi' : `${player} prende`} tutto`;
  const doubting = doubt.seat === view.you;
  const doubter = doubting ? 'dubiti' : `${seatName(view, doubt.seat)} dubita`;
  if (doubt.honest) return `${doubter}, ma era vero: ${doubting ? 'prendi' : 'prende'} tutto`;
  return `${doubter} e ha${doubting ? 'i' : ''} ragione: ${own ? 'prendi tutto tu' : `${player} prende tutto`}`;
}

export function note(view: AnyView, table: TableView): string {
  const { phase, turn, rank } = table;
  if (phase === 'over') return 'partita finita';
  if (phase === 'shown') return told(view, table);
  return turn === view.you ? `tocca a te: cala ${theRanks(rank)}, o fai finta` : `tocca a ${seatStatus(view, turn)}`;
}
