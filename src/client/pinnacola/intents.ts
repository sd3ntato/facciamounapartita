import { extendMeld, swapJoker } from '../../pinnacola/meld.ts';
import type { Variant } from '../../pinnacola/variant.ts';
import { send } from '../channel.ts';
import { ownSide } from '../laying/siding.ts';
import type { Drop } from '../laying/staging.ts';
import { shownTable, store } from '../store.ts';
import type { Target } from '../target.ts';
import { ownTable } from './tables.ts';

export function welcomed(variant: Variant, index: number, id: number): Target | null {
  const shown = shownTable();
  if (shown === null) return null;
  const { melds, owners } = ownTable(variant, shown);
  const meld = melds[index];
  if (meld === undefined) return null;
  const own = owners[index] === ownSide(store.view?.you ?? null);
  if (own && extendMeld(variant, meld, [id]) !== null) return { kind: 'meld', index };
  return swapJoker(variant, meld, id, own) === null ? null : { kind: 'joker', index };
}

export function act(variant: Variant, id: number, target: Drop): boolean {
  const shown = shownTable();
  if (shown === null) throw new Error('there is no table to play on');
  const { melds, owners, must } = ownTable(variant, shown);
  if (target.kind === 'pile') return send(must.includes(id) ? { type: 'undo' } : { type: 'discard', card: id });
  const meld = melds[target.index];
  const swapping = target.kind === 'joker' && meld !== undefined && swapJoker(variant, meld, id, owners[target.index] === ownSide(store.view?.you ?? null)) !== null;
  return send(swapping ? { type: 'swap', meld: target.index, card: id } : { type: 'attach', meld: target.index, cards: [id] });
}
