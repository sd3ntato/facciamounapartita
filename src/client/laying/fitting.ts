import type { Group } from '../../game/laid.ts';
import type { Meld } from '../../game/meld.ts';

export type Maker = (cards: readonly number[]) => Meld | null;

export function fitting<Shown extends Group>(groups: readonly Shown[], make: Maker): Shown[] {
  return groups.filter(({ cards }) => make(cards) !== null);
}
