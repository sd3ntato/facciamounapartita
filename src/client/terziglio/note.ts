import type { TableView } from '../../terziglio/table.ts';
import type { AnyView } from '../../views.ts';
import { seatName, seatStatus } from '../seat.ts';
import { ownTurn } from '../tressette/following.ts';
import { note as playing } from '../trick/note.ts';

function givenBack(view: AnyView, { asked }: TableView): string {
  const holder = asked?.holder ?? null;
  return holder === null ? '' : ` a ${seatName(view, holder)}`;
}

export function note(view: AnyView, table: TableView): string {
  const { phase, turn, asked, best } = table;
  const own = turn === view.you;
  switch (phase) {
    case 'passed': return 'passano tutti, si ridanno le carte';
    case 'call': return playing(view, table, 'chiama o passa');
    case 'ask': return own ? 'giochi tu contro due: chiedi una carta' : `${seatStatus(view, turn)} chiede una carta`;
    case 'repay': return own ? `scegli una carta da ridare${givenBack(view, table)}` : `${seatStatus(view, turn)} ridà una carta`;
    case 'monte': return `${asked?.holder === null ? 'era nel monte! ' : ''}il monte va a ${best === null ? '' : best.seat === view.you ? 'te' : seatName(view, best.seat)}`;
    case 'bury': return own ? 'scarta quattro carte' : `${seatStatus(view, turn)} scarta quattro carte`;
    default: return playing(view, table, ownTurn(table));
  }
}
