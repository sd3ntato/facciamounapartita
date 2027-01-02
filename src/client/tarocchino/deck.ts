import type { Thrown } from '../../game/trick.ts';
import { card, duty, playable } from '../../tarocchino/cards.ts';
import { graded, type Order } from '../ordering.ts';
import type { Page } from '../page.ts';

interface Owing {
  readonly phase: string;
  readonly hand: readonly number[] | null;
  readonly trick: readonly Thrown[];
}

export const picture: Page['picture'] = id => ({ src: `/tarocchino-bolognese/${card(id).file}.webp`, alt: card(id).name });

export function weight(id: number, order: Order): number {
  return graded(card(id).suit, card(id).strength, order);
}

export function barring({ hand, phase, trick }: Owing, id: number): string | null {
  const owed = duty(hand ?? [], trick);
  return phase !== 'play' || owed === null || playable(hand ?? [], trick).includes(id) ? null : `devi ${owed}`;
}

export function ownTurn({ hand, trick }: Owing): string {
  return duty(hand ?? [], trick)?.replace('rispondere', 'rispondi').replace('giocare', 'gioca') ?? 'gioca una carta';
}
