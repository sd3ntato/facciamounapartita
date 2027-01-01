import { suitName } from '../../game/neapolitan.ts';
import { holderIn } from '../../marafone/play.ts';
import type { TableView } from '../../marafone/table.ts';
import type { AnyView } from '../../views.ts';
import { partner, THROWN, told, type Sentence } from '../review/situation.ts';
import { seatName } from '../seat.ts';
import { trickSituation } from '../trick/situation.ts';
import type { Situation } from '../page.ts';

function chosen(view: AnyView, { namer, trump }: TableView): Sentence {
  if (trump === null) return null;
  return namer === view.you ? `La briscola è ${suitName(trump)}, l’hai scelta tu.` : `La briscola è ${suitName(trump)}, l’ha scelta ${seatName(view, namer)}.`;
}

function spoken(view: AnyView, { trick, word }: TableView): Sentence {
  const [first] = trick;
  return word === null || first === undefined ? null : `${seatName(view, first.seat)} ha detto «${word}».`;
}

export function situation(view: AnyView, table: TableView): Situation {
  const { phase, trick, trump } = table;
  if (phase === 'name') return { asked: 'che seme scegli come briscola?', context: told('La mano comincia adesso: la briscola la scegli tu, e poi apri tu la prima presa.', partner(view)) };
  return { asked: THROWN, context: told(chosen(view, table), trickSituation(view, table, holderIn(trick, trump), 0), spoken(view, table)) };
}
