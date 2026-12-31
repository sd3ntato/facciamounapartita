import { card, RANKS, SUITS } from '../game/neapolitan.ts';
import { HAND } from './moves.ts';

const ACE = 1;
const ACE_POINTS = 11;
const FIGURE_POINTS = 10;
const LOWEST_FIGURE = 8;
const BEST = 400;
const RUNS = 300;
const TRIPLES = 200;

export type Shape = 'aces' | 'run' | 'triple' | 'points';

export interface Worth {
  readonly shape: Shape;
  readonly points: number;
  readonly value: number;
}

export function pointsOf(id: number): number {
  const { rank } = card(id);
  if (rank === ACE) return ACE_POINTS;
  return rank >= LOWEST_FIGURE ? FIGURE_POINTS : rank;
}

function heightOf(id: number): number {
  const { rank } = card(id);
  return rank === ACE ? RANKS + 1 : rank;
}

export function worthOf(hand: readonly number[]): Worth {
  const points = Math.max(...SUITS.map(suit => hand.filter(id => card(id).suit === suit).reduce((total, id) => total + pointsOf(id), 0)));
  const heights = hand.map(heightOf).sort((a, b) => b - a);
  const [top] = heights;
  if (hand.length < HAND || top === undefined) return { shape: 'points', points, value: points };
  const suits = new Set(hand.map(id => card(id).suit)).size;
  if (heights.every(height => height === top)) return top > RANKS ? { shape: 'aces', points, value: BEST } : { shape: 'triple', points, value: TRIPLES - top };
  if (suits === 1 && heights.every((height, step) => height === top - step)) return { shape: 'run', points, value: RUNS + top };
  return { shape: 'points', points, value: points };
}
