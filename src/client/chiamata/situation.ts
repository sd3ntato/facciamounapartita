import { NEEDED } from '../../chiamata/calling.ts';
import { partnerFor } from '../../chiamata/siding.ts';
import type { Offer } from '../../chiamata/state.ts';
import type { TableView } from '../../chiamata/table.ts';
import { holderOf } from '../../briscola/weighing.ts';
import { card, suitName } from '../../game/neapolitan.ts';
import type { AnyView } from '../../views.ts';
import { rivals, THROWN, told, type Sentence } from '../review/situation.ts';
import { seatName } from '../seat.ts';
import { namesOf } from '../sides.ts';
import { trickSituation } from '../trick/situation.ts';
import { theRank } from './names.ts';
import type { Situation } from '../page.ts';

function offered({ points, rank }: Offer): string {
  return points === NEEDED ? theRank(rank) : `${theRank(rank)}, a ${String(points)} punti`;
}

function bidding(view: AnyView, { best, players }: TableView): string {
  const out = rivals(view).filter(seat => players[seat]?.passed === true);
  const highest = best === null ? 'Nessuno ha ancora chiamato.' : `Per ora chiama ${seatName(view, best.seat)}: ${offered(best)}.`;
  if (out.length === 0) return told(highest, 'Non ha ancora passato nessuno.');
  return told(highest, out.length === 1 ? `Ha passato ${namesOf(view, out)}.` : `Hanno passato ${namesOf(view, out)}.`);
}

function siding(view: AnyView, table: TableView, caller: number): string {
  const mate = partnerFor(table, view.you);
  if (mate === null) return caller === view.you ? 'Non sai ancora chi è il tuo compagno.' : 'Non si sa ancora chi è il compagno.';
  if (mate === view.you) return caller === view.you ? 'Giochi da solo.' : 'La carta chiamata ce l’hai tu: il compagno segreto sei tu.';
  return caller === view.you ? `Il tuo compagno è ${seatName(view, mate)}.` : `Il suo compagno è ${seatName(view, mate)}.`;
}

function calledBy(view: AnyView, table: TableView): Sentence {
  const { best, called } = table;
  if (best === null || called === null) return null;
  const asked = `${theRank(card(called).rank)} di ${suitName(card(called).suit)}`;
  return told(best.seat === view.you ? `Hai chiamato tu ${asked}.` : `${seatName(view, best.seat)} ha chiamato ${asked}.`, siding(view, table, best.seat));
}

export function situation(view: AnyView, table: TableView): Situation {
  const { called, phase, trick } = table;
  if (phase === 'call') return { asked: 'chiami o passi?', context: bidding(view, table) };
  return { asked: THROWN, context: told(calledBy(view, table), trickSituation(view, table, called === null ? null : holderOf(trick, card(called).suit), 0)) };
}
