import { holderIn } from '../../belote/cards.ts';
import type { TableView } from '../../belote/table.ts';
import { suitName } from '../../game/french.ts';
import type { AnyView } from '../../views.ts';
import { page, type Situation } from '../page.ts';
import { partner, THROWN, told } from '../review/situation.ts';
import { seatName } from '../seat.ts';
import { trickSituation } from '../trick/situation.ts';

function passed(passes: number, seats: number): string {
  if (passes === 0) return 'Parli per primo.';
  return passes < seats ? `Hanno già passato in ${String(passes)}.` : 'Al primo giro hanno passato tutti: ora la briscola può essere solo un altro seme.';
}

function chosen(view: AnyView, { bidder, trump }: TableView): string | null {
  if (bidder === null || trump === null) return null;
  return bidder === view.you ? `La briscola è ${suitName(trump)}, l’hai scelta tu.` : `La briscola è ${suitName(trump)}, l’ha scelta ${seatName(view, bidder)}.`;
}

export function situation(view: AnyView, table: TableView): Situation {
  const { passes, phase, players, trick, trump, turned } = table;
  if (phase === 'accept') return { asked: passes < players.length ? 'prendi o passi?' : 'scegli un altro seme o passi?', context: told(`La carta girata è ${page().picture(turned).alt}.`, passed(passes, players.length), partner(view)) };
  return { asked: THROWN, context: told(chosen(view, table), trickSituation(view, table, holderIn(trick, trump), 0)) };
}
