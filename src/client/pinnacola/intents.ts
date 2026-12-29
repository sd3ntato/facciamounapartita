import { extendMeld } from '../../pinnacola/meld.ts';
import { swapJoker } from '../../scala40/combine.ts';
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
  if (meld === undefined) return null;
  if (owners[index] === ownSide(store.view?.you ?? null) && extendMeld(meld, [id]) !== null) return { kind: 'meld', index };
  return swapJoker(meld, id) === null ? null : { kind: 'joker', index };
}

export function act(id: number, target: Drop): void {
  const shown = shownTable();
  if (shown === null) throw new Error('there is no table to play on');
  const { melds, must } = ownTable(shown);
  if (target.kind === 'pile') {
    if (must.includes(id)) send({ type: 'undo' });
    else send({ type: 'discard', card: id });
    return;
  }
  const meld = melds[target.index];
  if (target.kind === 'joker' && meld !== undefined && swapJoker(meld, id) !== null) send({ type: 'swap', meld: target.index, card: id });
  else send({ type: 'attach', meld: target.index, cards: [id] });
}
