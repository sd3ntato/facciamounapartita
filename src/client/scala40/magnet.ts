import { extendMeld, swapJoker } from '../../scala40/combine.ts';
import type { Meld } from '../../scala40/meld.ts';

export function welcome(meld: Meld, id: number): 'meld' | 'joker' | null {
  if (extendMeld(meld, [id]) !== null) return 'meld';
  return swapJoker(meld, id) === null ? null : 'joker';
}
