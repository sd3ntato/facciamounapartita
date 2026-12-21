import { makeMeld, swapJoker } from '../game/combine.ts';
import { meldPoints } from '../game/meld.ts';
import type { Place } from '../game/state.ts';
import { send } from './channel.ts';
import { changed, holdingTaken, store } from './store.ts';

export type Target =
  | { readonly kind: 'table'; readonly at: Place }
  | { readonly kind: 'hand' }
  | { readonly kind: 'pile' }
  | { readonly kind: 'group' | 'meld' | 'joker'; readonly index: number };

export function stagedPoints(): number {
  return store.staged.reduce((total, group) => {
    const laid = makeMeld(group.cards);
    return total + (laid === null ? 0 : meldPoints(laid));
  }, 0);
}

export function restage(key: number, at: Place, live: boolean): void {
  const group = store.staged.find(held => held.key === key);
  if (group === undefined) throw new Error(`group ${String(key)} is not staged`);
  group.at = at;
  send({ type: 'stage', groups: store.staged, live });
}

function onJoker(id: number, index: number): void {
  const laid = store.view?.table?.melds[index];
  if (laid === undefined) throw new Error(`meld ${String(index)} is not on the table`);
  if (swapJoker(laid, id) === null) send({ type: 'attach', meld: index, cards: [id] });
  else send({ type: 'swap', meld: index, card: id });
}

function throwAway(id: number): void {
  const table = store.view?.table;
  if (table !== null && table !== undefined && holdingTaken(table) && table.taken === id) send({ type: 'undo' });
  else send({ type: 'discard', card: id });
}

export function drop(id: number, target: Target): void {
  const before = JSON.stringify(store.staged);
  const groups = store.staged.map(group => ({ key: group.key, cards: group.cards.filter(held => held !== id), at: group.at }));
  if (target.kind === 'table') groups.push({ key: store.keys++, cards: [id], at: target.at });
  if (target.kind === 'group') {
    const group = groups[target.index];
    if (group === undefined) throw new Error(`group ${String(target.index)} does not exist`);
    group.cards.push(id);
  }
  store.staged = groups.filter(group => group.cards.length > 0);
  if (JSON.stringify(store.staged) !== before) send({ type: 'stage', groups: store.staged, live: false });
  if (target.kind === 'meld') send({ type: 'attach', meld: target.index, cards: [id] });
  if (target.kind === 'joker') onJoker(id, target.index);
  if (target.kind === 'pile') throwAway(id);
  changed();
}
