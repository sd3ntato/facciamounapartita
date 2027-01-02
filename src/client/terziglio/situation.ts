import { BURIED } from '../../terziglio/calling.ts';
import { holder } from '../../tressette/play.ts';
import type { Best } from '../../terziglio/state.ts';
import type { TableView } from '../../terziglio/table.ts';
import type { AnyView } from '../../views.ts';
import { rivals, THROWN, told, type Sentence } from '../review/situation.ts';
import { seatName } from '../seat.ts';
import { namesOf } from '../sides.ts';
import { trickSituation } from '../trick/situation.ts';
import type { Situation } from '../page.ts';

function bidding(view: AnyView, { best, players }: TableView): string {
  if (best !== null) return `Finora l’offerta più alta è «${best.contract}», di ${seatName(view, best.seat)}.`;
  return players.some(({ passed }) => passed) ? 'Nessuno ha ancora chiamato.' : 'Parli per primo: nessuno ha ancora chiamato o passato.';
}

export function against(view: AnyView, best: Pick<Best, 'seat'> | null): Sentence {
  if (best === null) return null;
  if (best.seat === view.you) return 'Hai chiamato tu, e giochi da solo contro gli altri due.';
  return `Ha chiamato ${seatName(view, best.seat)}: giochi in coppia con ${namesOf(view, rivals(view).filter(seat => seat !== best.seat))}.`;
}

export function situation(view: AnyView, table: TableView): Situation {
  const { phase, trick } = table;
  if (phase === 'call') return { asked: 'chiami o passi?', context: bidding(view, table) };
  if (phase === 'bury') return { asked: `quali ${String(BURIED)} carte scarti? toccale, poi tocca «scarto»`, context: told(against(view, table.best), `Hai preso il monte e devi scartare ${String(BURIED)} carte.`) };
  return { asked: THROWN, context: told(against(view, table.best), trickSituation(view, table, holder(trick), 0)) };
}
