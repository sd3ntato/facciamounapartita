import { extendMeld } from '../../burraco/meld.ts';
import { send } from '../channel.ts';
import { ownSide } from '../laying/siding.ts';
import type { Drop } from '../laying/staging.ts';
import { shownTable, store } from '../store.ts';
import type { Target } from '../target.ts';
import { ownTable } from './tables.ts';

export function welcomed(index: number, id: number): Target | null {
  const shown = shownTable();
  if (shown === null) return null;
  const { melds, owners } = ownTable(shown);
  const meld = melds[index];
  if (meld === undefined || owners[index] !== ownSide(store.view?.you ?? null)) return null;
  return extendMeld(meld, [id]) === null ? null : { kind: 'meld', index };
}

export function act(id: number, target: Drop): void {
  if (target.kind === 'pile') send({ type: 'discard', card: id });
  else send({ type: 'attach', meld: target.index, cards: [id] });
}
