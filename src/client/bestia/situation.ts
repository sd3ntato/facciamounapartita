import { seatsWith, takerIn } from '../../bestia/play.ts';
import type { TableView } from '../../bestia/table.ts';
import { card, suitName } from '../../game/neapolitan.ts';
import type { AnyView } from '../../views.ts';
import { amountOf } from '../betting/chips.ts';
import { rivals, told } from '../review/situation.ts';
import { namesOf } from '../sides.ts';
import { trickNumber, trickPlayed } from '../trick/situation.ts';

function entered(view: AnyView, { dealer, players }: TableView): string {
  const within = (standing: 'in' | 'passed'): number[] => seatsWith(players, dealer, standing).filter(seat => seat !== view.you);
  const [playing, out] = [within('in'), within('passed')];
  const said = playing.length === 0 ? 'Finora non gioca nessuno.' : playing.length === 1 ? `Gioca ${namesOf(view, playing)}.` : `Giocano ${namesOf(view, playing)}.`;
  return told(said, out.length === 0 ? null : out.length === 1 ? `Ha passato ${namesOf(view, out)}.` : `Hanno passato ${namesOf(view, out)}.`);
}

export function situation(view: AnyView, table: TableView): string {
  const { hand, phase, players, pot, trick, trump } = table;
  const stakes = `La briscola è ${suitName(card(trump).suit)}, nel piatto ci sono ${amountOf(pot)}.`;
  if (phase === 'offer') return told(stakes, entered(view, table), 'Tu avevi passato: puoi ancora entrare, ma cambiando tutte e tre le carte.');
  if (phase === 'speak') return told(stakes, entered(view, table));
  const against = rivals(view).filter(seat => players[seat]?.standing === 'in');
  return told(stakes, `Giochi contro ${namesOf(view, against)}.`, trickNumber(players, hand?.length ?? 0, 0), trickPlayed(view, trick, takerIn({ trick, trump })));
}
