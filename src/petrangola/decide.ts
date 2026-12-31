import { best } from '../game/best.ts';
import { card } from '../game/neapolitan.ts';
import { pointsOf, worthOf } from './hands.ts';
import { type Barter, HAND, type Play } from './moves.ts';
import type { TableView } from './table.ts';

const ENOUGH: readonly number[] = [26, 25, 24];
const FEWEST = 2;
const HASTE = 0.7;
const PROMISE = 0.35;

function pairs(cards: readonly number[]): number[][] {
  return cards.flatMap((one, at) => cards.slice(at + 1).map(other => [one, other]));
}

export function barters(hand: readonly number[], monte: readonly number[]): Barter[] {
  const one = hand.flatMap(given => monte.map((taken): Barter => ({ type: 'barter', cards: [given], take: [taken] })));
  const two = pairs(hand).flatMap(given => pairs(monte).map((taken): Barter => ({ type: 'barter', cards: given, take: taken })));
  return [...one, ...two, { type: 'barter', cards: [...hand], take: [...monte] }];
}

export function after(hand: readonly number[], { cards, take }: Barter): number[] {
  return [...hand.filter(id => !cards.includes(id)), ...take];
}

function promise(hand: readonly number[]): number {
  const { value, points } = worthOf(hand);
  const suits = hand.map(id => hand.filter(other => card(other).suit === card(id).suit).length);
  return value + PROMISE * (Math.max(...suits) - 1) * HAND + points / 100 - PROMISE * Math.min(...hand.map(pointsOf)) / HAND;
}

export function decide({ phase, hand, monte, knocker, players, plays }: TableView): Play {
  if (hand === null || monte === null) throw new Error('a bot cannot play without its hand');
  if (phase === 'peek') return { type: promise(monte) > promise(hand) ? 'switch' : 'keep' };
  const offers = barters(hand, monte);
  const own = worthOf(hand).value;
  if (knocker !== null) {
    const chosen = best(offers, offer => worthOf(after(hand, offer)).value);
    return chosen !== null && worthOf(after(hand, chosen)).value > own ? chosen : { type: 'rest' };
  }
  const alive = players.filter(({ lives }) => lives > 0).length;
  const enough = (ENOUGH[alive - FEWEST] ?? 0) - HASTE * Math.floor(plays / alive);
  if (own >= enough) return { type: 'knock' };
  const all = after(hand, offers[offers.length - 1] ?? { type: 'barter', cards: [], take: [] });
  const chosen = best(offers.slice(0, worthOf(all).value >= enough ? offers.length : -1), offer => promise(after(hand, offer)));
  if (chosen === null) throw new Error('there is nothing to barter');
  return promise(after(hand, chosen)) < promise(hand) - 3 ? { type: 'knock' } : chosen;
}
