import type { Draft } from './laid.ts';

export interface Advice {
  readonly text: string;
  readonly cards: readonly number[];
  readonly spot: 'stock' | 'pile' | null;
}

export type Naming = (id: number) => string;

function within(cards: readonly number[], others: readonly number[]): boolean {
  return cards.every(id => others.includes(id));
}

export function alike(one: Pick<Draft, 'cards'>, other: Pick<Draft, 'cards'>): boolean {
  return one.cards.length === other.cards.length && within(one.cards, other.cards);
}

export function told(text: string, cards: readonly number[]): Advice {
  return { text, cards, spot: null };
}

export function called(cards: readonly number[], naming: Naming): string {
  const [only, ...others] = cards;
  return only !== undefined && others.length === 0 ? naming(only) : 'le carte segnate';
}

export function staging(draft: readonly Draft[], groups: readonly Draft[], naming: Naming): Advice {
  const stray = draft.find(laid => !groups.some(group => within(laid.cards, group.cards)));
  if (stray !== undefined) return told(`riprendi in mano ${called(stray.cards, naming)}`, stray.cards);
  const missing = groups.find(group => !draft.some(laid => alike(laid, group)));
  if (missing === undefined) throw new Error('the advice is to lay what is already laid');
  return told('metti insieme sul tavolo le carte segnate', missing.cards);
}

export function throwing({ card }: { readonly card: number }, naming: Naming): Advice {
  return told(`gioca ${naming(card)}`, [card]);
}
