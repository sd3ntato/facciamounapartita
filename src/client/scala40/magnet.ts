import { extendMeld, swapJoker } from '../../scala40/combine.ts';
import type { Meld } from '../../scala40/meld.ts';
import type { Box } from '../../geometry.ts';

const TOUCH = 8;

export function touching(a: Box, b: Box): number {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w < TOUCH || h < TOUCH ? 0 : w * h;
}

export function welcome(meld: Meld, id: number): 'meld' | 'joker' | null {
  if (extendMeld(meld, [id]) !== null) return 'meld';
  return swapJoker(meld, id) === null ? null : 'joker';
}
