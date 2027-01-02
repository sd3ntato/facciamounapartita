import { present } from '../../game/errors.ts';
import { bondOf } from '../../game/pairing.ts';
import type { AnyView } from '../../views.ts';
import { cardsOf } from '../counting.ts';
import { page } from '../page.ts';
import { seatName } from '../seat.ts';

export type Sentence = string | null;

export const THROWN = 'che carta giochi? toccala o trascinala sul tavolo';

export function told(...sentences: readonly Sentence[]): string {
  return sentences.filter(sentence => sentence !== null).join(' ');
}

export function ownSeat({ you }: AnyView): number {
  return present(you, 'nobody is sitting at the exercise');
}

export function rivals(view: AnyView): number[] {
  return view.seats.flatMap((_, seat) => (seat === view.you ? [] : [seat]));
}

export function partner(view: AnyView): Sentence {
  const mate = rivals(view).find(seat => bondOf(page().game)(ownSeat(view), seat, view.seats.length));
  return mate === undefined ? null : `Il tuo compagno è ${seatName(view, mate)}.`;
}

export function left(stock: number): string {
  return stock === 0 ? 'Il mazzo è finito.' : `Nel mazzo: ${cardsOf(stock)}.`;
}
