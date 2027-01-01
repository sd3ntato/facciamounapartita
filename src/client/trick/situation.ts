import type { Thrown } from '../../game/trick.ts';
import type { AnyView } from '../../views.ts';
import { page } from '../page.ts';
import { ownSeat, partner, type Sentence, told } from '../review/situation.ts';
import { seatName } from '../seat.ts';
import type { TrickTable } from './tables.ts';

export function trickPlayed(view: AnyView, trick: readonly Thrown[], holder: Thrown | null): Sentence {
  const [first, ...others] = trick;
  if (first === undefined) return 'Apri tu la presa.';
  const { seat, card } = others.length === 0 || holder === null ? first : holder;
  const name = page().picture(card).alt;
  return others.length === 0 ? `${seatName(view, seat)} ha giocato ${name}.` : `Per ora prende ${seatName(view, seat)} con ${name}.`;
}

function following(view: AnyView, trick: readonly Thrown[]): Sentence {
  const seats = view.seats.length;
  const after = seats - trick.length - 1;
  if (seats === 2 || trick.length === 0 || after > 1) return null;
  return after === 0 ? 'Giochi per ultimo.' : `Dopo di te gioca solo ${seatName(view, (ownSeat(view) + 1) % seats)}.`;
}

export function trickNumber(players: readonly { readonly tricks: number }[], held: number, stock: number): string {
  const taken = players.reduce((sum, { tricks }) => sum + tricks, 0);
  return `Presa ${String(taken + 1)} di ${String(taken + held + stock / players.length)}.`;
}

export function trickSituation(view: AnyView, { players, hand, trick }: TrickTable, holder: Thrown | null, drawn: number): string {
  return told(trickNumber(players, hand?.length ?? 0, drawn), trickPlayed(view, trick, holder), following(view, trick), partner(view));
}
