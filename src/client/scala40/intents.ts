import { makeMeld, swapJoker } from '../../scala40/combine.ts';
import { meldPoints } from '../../scala40/meld.ts';
import type { Place } from '../../geometry.ts';
import { send } from '../channel.ts';
import { changed } from '../store.ts';
import type { Target } from '../target.ts';
import { current, holdingTaken, laying } from './laying.ts';

export function stagedPoints(): number {
  return laying.staged.reduce((total, group) => {
    const laid = makeMeld(group.cards);
    return total + (laid === null ? 0 : meldPoints(laid));
  }, 0);
}

export function restage(key: number, at: Place, live: boolean): void {
  const group = laying.staged.find(held => held.key === key);
  if (group === undefined) throw new Error(`group ${String(key)} is not staged`);
  group.at = at;
  send({ type: 'stage', groups: laying.staged, live });
}

function onJoker(id: number, index: number): void {
  const laid = current()?.melds[index];
  if (laid === undefined) throw new Error(`meld ${String(index)} is not on the table`);
  if (swapJoker(laid, id) === null) send({ type: 'attach', meld: index, cards: [id] });
  else send({ type: 'swap', meld: index, card: id });
}

function throwAway(id: number): void {
  const table = current();
  if (table !== null && holdingTaken(table) && table.taken === id) send({ type: 'undo' });
  else send({ type: 'discard', card: id });
}

export function drop(id: number, target: Target): void {
  const before = JSON.stringify(laying.staged);
  const groups = laying.staged.map(group => ({ key: group.key, cards: group.cards.filter(held => held !== id), at: group.at }));
  if (target.kind === 'table') groups.push({ key: laying.keys++, cards: [id], at: target.at });
  if (target.kind === 'group') {
    const group = groups[target.index];
    if (group === undefined) throw new Error(`group ${String(target.index)} does not exist`);
    group.cards.push(id);
  }
  laying.staged = groups.filter(group => group.cards.length > 0);
  if (JSON.stringify(laying.staged) !== before) send({ type: 'stage', groups: laying.staged, live: false });
  if (target.kind === 'meld') send({ type: 'attach', meld: target.index, cards: [id] });
  if (target.kind === 'joker') onJoker(id, target.index);
  if (target.kind === 'pile') throwAway(id);
  changed();
}
