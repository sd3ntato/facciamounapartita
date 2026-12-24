import { card, type Suit } from '../game/neapolitan.ts';

const HONOURS = [3, 2, 1] as const;
const LEAST = 3;
const SUITS = [0, 1, 2, 3] as const;

export type Call =
  | { readonly kind: 'napoletana'; readonly suit: Suit; readonly points: number }
  | { readonly kind: 'alike'; readonly rank: number; readonly missing: Suit | null; readonly points: number };

function napoletane(hand: readonly number[]): Call[] {
  return SUITS.filter(suit => HONOURS.every(rank => hand.some(id => card(id).suit === suit && card(id).rank === rank))).map(suit => ({ kind: 'napoletana', suit, points: HONOURS.length }));
}

function alike(hand: readonly number[]): Call[] {
  return HONOURS.flatMap((rank): Call[] => {
    const suits = hand.filter(id => card(id).rank === rank).map(id => card(id).suit);
    return suits.length < LEAST ? [] : [{ kind: 'alike', rank, missing: SUITS.find(suit => !suits.includes(suit)) ?? null, points: suits.length }];
  });
}

export function callsIn(hand: readonly number[]): Call[] {
  return [...napoletane(hand), ...alike(hand)];
}

export function callsWith(hand: readonly number[], drawn: number): Call[] {
  const { rank, suit } = card(drawn);
  if (!HONOURS.some(honour => honour === rank)) return [];
  return callsIn(hand).filter(call => (call.kind === 'napoletana' ? call.suit === suit : call.rank === rank));
}
