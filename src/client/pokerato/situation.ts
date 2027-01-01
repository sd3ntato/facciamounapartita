import { laidOf, type TableView } from '../../pokerato/table.ts';
import { potOf } from '../../pokerato/stakes.ts';
import type { AnyView } from '../../views.ts';
import { amountOf } from '../betting/chips.ts';
import { betAsked, bets } from '../betting/situation.ts';
import type { Situation } from '../page.ts';
import { told } from '../review/situation.ts';
import { situation as laid } from '../scala40/situation.ts';

export function situation(view: AnyView, table: TableView): Situation {
  const pot = `Nel piatto ci sono ${amountOf(potOf(table.players))}.`;
  if (table.phase === 'bet') return { asked: betAsked(table.players, 'passes'), context: told('Hai appena ricevuto le carte, e prima di giocare si punta.', pot, bets(view, table.players)) };
  const { asked, context } = laid(view, laidOf(table));
  return { asked, context: told(context, pot) };
}
