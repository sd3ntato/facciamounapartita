import type { LotView, TableView } from '../../fair/table.ts';
import { entry } from '../../game/errors.ts';
import type { AnyView } from '../../views.ts';
import { amountOf } from '../betting/chips.ts';
import { cardsOf } from '../counting.ts';
import { ownSeat, type Sentence, told } from '../review/situation.ts';
import { seatName } from '../seat.ts';
import { namesOf } from '../sides.ts';
import { figureName } from './names.ts';
import type { Situation } from '../page.ts';

function offered(view: AnyView, { cards, seller, size }: LotView): string {
  const [only, ...others] = cards ?? [];
  if (only !== undefined && others.length === 0) return seller === null ? `All’asta c’è ${figureName(only)}.` : `${seatName(view, seller)} vende ${figureName(only)}.`;
  return cards === null ? `All’asta ci sono ${String(size)} carte coperte.` : `All’asta ci sono ${String(size)} carte scoperte.`;
}

function highest(view: AnyView, { best, out }: LotView): Sentence {
  const quit = out.length === 0 ? null : out.length === 1 ? `Si è ritirato ${namesOf(view, out)}.` : `Si sono ritirati ${namesOf(view, [...out].sort((one, other) => one - other))}.`;
  return told(best === null ? 'Nessuno ha ancora offerto.' : `L’offerta più alta è di ${seatName(view, best.seat)}, ${amountOf(best.amount)}.`, quit);
}

export function situation(view: AnyView, table: TableView): Situation {
  const { drawn, lot, players, pot } = table;
  const { cards, chips } = entry(players, ownSeat(view), 'player');
  return { asked: lot === null ? 'vendi una carta o le tieni? per venderla toccala' : 'rilanci o passi? per rilanciare tocca una fiche', context: told(
    lot === null ? `È il mercato: sono già uscite ${String(drawn.length)} carte che non vincono, e si può vendere una delle proprie.` : told(offered(view, lot), highest(view, lot)),
    `Tu hai ${cardsOf(cards)} e ${amountOf(chips)}, nel piatto dei premi ci sono ${amountOf(pot)}.`,
  ) };
}
