import { BURIED } from '../../bolognese/calling.ts';
import type { TableView } from '../../bolognese/table.ts';
import { holder } from '../../tarocchino/cards.ts';
import type { AnyView } from '../../views.ts';
import type { Situation } from '../page.ts';
import { THROWN, told } from '../review/situation.ts';
import { seatName } from '../seat.ts';
import { against } from '../terziglio/situation.ts';
import { trickSituation } from '../trick/situation.ts';

function bidding(view: AnyView, { best, players }: TableView): string {
  if (best !== null) return `${seatName(view, best.seat)} vuole giocare da solo con il pozzo.`;
  return players.some(({ said }) => said !== null) ? 'Chi ha parlato prima ha passato.' : 'Parli per primo.';
}

export function situation(view: AnyView, table: TableView): Situation {
  const { phase, trick, best } = table;
  if (phase === 'call') return { asked: best === null ? 'giochi da solo o passi?' : 'dici va bene o fai di tuo?', context: bidding(view, table) };
  if (phase === 'bury') return { asked: `quali ${String(BURIED)} carte scarti? toccale, poi tocca «scarto»`, context: `Giochi da solo contro gli altri due. Hai preso il pozzo e devi scartare ${String(BURIED)} carte: contano tra le tue prese.` };
  return { asked: THROWN, context: told(against(view, best), trickSituation(view, table, holder(trick), 0)) };
}
