import type { Place } from '../geometry.ts';
import { invalid, refuse } from './errors.ts';
import type { Holder } from './hand.ts';

export interface Draft {
  readonly key: number;
  readonly cards: readonly number[];
  readonly at: Place;
}

export interface Group {
  readonly cards: readonly number[];
}

export interface Laid {
  readonly melds: readonly Group[];
  readonly places: readonly Place[];
  readonly draft: readonly Draft[];
}

export type Laying =
  | { readonly type: 'stage'; readonly groups: readonly Draft[]; readonly live: boolean }
  | { readonly type: 'place'; readonly meld: number; readonly at: Place; readonly live: boolean };

export const UNFIT = 'combinazione non valida: le carte sono tornate in mano';

export function laidTurn({ phase, turn }: { readonly phase: string; readonly turn: number }): number | null {
  return phase === 'draw' || phase === 'play' ? turn : null;
}

export function fleeting(move: { readonly type: string } | Laying): boolean {
  return 'live' in move && move.live;
}

export function stage(game: { draft: Draft[] }, { hand }: Holder, groups: readonly Draft[]): void {
  const cards = cardsOf(groups);
  if (new Set(groups.map(group => group.key)).size !== groups.length || groups.some(group => group.cards.length === 0)) throw invalid();
  refuse(new Set(cards).size !== cards.length || cards.some(id => !hand.includes(id)), 'quelle carte non sono in mano');
  game.draft = groups.map(group => ({ key: group.key, cards: [...group.cards], at: group.at }));
}

export function cardsOf(groups: readonly Group[]): number[] {
  return groups.flatMap(({ cards }) => cards);
}

export function lifted(draft: readonly Draft[], ids: readonly number[]): Draft[] {
  return draft.map(group => ({ ...group, cards: group.cards.filter(id => !ids.includes(id)) })).filter(({ cards }) => cards.length > 0);
}

export function place(game: { readonly melds: readonly Group[]; places: Place[] }, index: number, at: Place): void {
  refuse(index >= game.melds.length, 'quella combinazione non è in tavola');
  game.places[index] = at;
}

export function withAnother(groups: readonly Draft[], cards: readonly number[], at: Place): Draft[] {
  return [...groups, { key: Math.max(-1, ...groups.map(({ key }) => key)) + 1, cards, at }];
}

export function withGrown(groups: readonly Draft[], grown: number, cards: readonly number[]): Draft[] {
  return groups.map((group, index) => (index === grown ? { ...group, cards: [...group.cards, ...cards] } : group));
}
