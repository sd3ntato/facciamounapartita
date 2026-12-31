import { extendMeld } from '../../burraco/meld.ts';
import { teamOf } from '../../burraco/state.ts';
import { send } from '../channel.ts';
import type { Drop } from '../laying/staging.ts';
import { shownTable, store } from '../store.ts';
import type { Target } from '../target.ts';
import { ownTable } from './tables.ts';

export function welcomed(index: number, id: number): Target | null {
  const shown = shownTable();
  if (shown === null) return null;
  const table = ownTable(shown);
  const { melds, owners } = table;
  const meld = melds[index];
  if (meld === undefined || owners[index] !== teamOf(table, store.view?.you ?? 0)) return null;
  return extendMeld(meld, [id]) === null ? null : { kind: 'meld', index };
}

export function act(id: number, target: Drop): boolean {
  return send(target.kind === 'pile' ? { type: 'discard', card: id } : { type: 'attach', meld: target.index, cards: [id] });
}
