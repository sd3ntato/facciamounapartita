import type { AnyView } from '../../views.ts';
import { cardsOf } from '../counting.ts';
import { page } from '../page.ts';
import { partner, rivals, type Sentence, told } from '../review/situation.ts';
import { seatName } from '../seat.ts';

interface Spread {
  readonly phase: string;
  readonly players: readonly { readonly cards: number }[];
  readonly discard: number | null;
  readonly stock: number;
}

const LOW = 10;

export function held(view: AnyView, players: Spread['players']): string {
  return rivals(view).map(seat => `A ${seatName(view, seat)} ${players[seat]?.cards === 1 ? 'resta' : 'restano'} ${cardsOf(players[seat]?.cards ?? 0)}.`).join(' ');
}

export function pulled(phase: string): string {
  return phase === 'draw' ? 'Devi ancora pescare.' : 'Hai già pescato.';
}

export function topmost(phase: string, discard: number | null): Sentence {
  if (phase !== 'draw') return null;
  return discard === null ? 'Non ci sono scarti da prendere.' : `L’ultimo scarto è ${page().picture(discard).alt}.`;
}

export function laidSituation(view: AnyView, { discard, phase, players, stock }: Spread, ...own: readonly Sentence[]): string {
  return told(pulled(phase), topmost(phase, discard), ...own, held(view, players), stock < LOW ? `Nel mazzo ci sono solo ${cardsOf(stock)}.` : null, partner(view));
}

const PILES = { discards: ['gli scarti', 'sugli scarti'], well: ['il pozzo', 'sul pozzo'] } as const;

export function laidAsked(phase: string, pile: keyof typeof PILES): string {
  const [the, onto] = PILES[pile];
  return phase === 'draw' ? `peschi o prendi ${the}? tocca il mazzo o ${the}` : `che carta scarti? trascinala ${onto}`;
}
