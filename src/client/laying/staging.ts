import type { Place } from '../../geometry.ts';
import { send } from '../channel.ts';
import { changed } from '../store.ts';
import type { Target } from '../target.ts';
import { fitting, type Maker } from './fitting.ts';
import { laying, type Staged } from './laying.ts';

export type Drop = Exclude<Target, { readonly kind: 'table' | 'hand' | 'group' }>;

export function takeBack(make: Maker): void {
  const kept = fitting(laying.staged, make);
  if (kept.length === laying.staged.length) return;
  laying.staged = kept;
  send({ type: 'stage', groups: kept, live: false });
}

export function rearrange(groups: Staged[]): void {
  laying.staged = groups;
  send({ type: 'stage', groups, live: false });
  changed();
}

export function restage(key: number, at: Place, live: boolean): void {
  const group = laying.staged.find(held => held.key === key);
  if (group === undefined) throw new Error(`group ${String(key)} is not staged`);
  group.at = at;
  send({ type: 'stage', groups: laying.staged, live });
}

export function dropWith(act: (id: number, target: Drop) => void): (id: number, target: Target) => void {
  return (id, target) => {
    const before = JSON.stringify(laying.staged);
    const groups = laying.staged.map(group => ({ key: group.key, cards: group.cards.filter(held => held !== id), at: group.at }));
    if (target.kind === 'table') groups.push({ key: laying.keys++, cards: [id], at: target.at });
    if (target.kind === 'group') {
      const group = groups[target.index];
      if (group === undefined) throw new Error(`group ${String(target.index)} does not exist`);
      group.cards.push(id);
    }
    laying.staged = groups.filter(group => group.cards.length > 0);
    if (target.kind !== 'table' && target.kind !== 'group' && target.kind !== 'hand') act(id, target);
    else if (JSON.stringify(laying.staged) !== before) send({ type: 'stage', groups: laying.staged, live: false });
    changed();
  };
}
