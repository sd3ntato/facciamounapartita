import type { Place } from '../../geometry.ts';
import { send } from '../channel.ts';
import { changed } from '../store.ts';
import type { Target } from '../target.ts';
import { awaitDraft } from './awaiting.ts';
import { fitting, type Maker } from './fitting.ts';
import { laying, type Staged } from './laying.ts';

export type Drop = Exclude<Target, { readonly kind: 'table' | 'hand' | 'group' }>;

function propose(live: boolean): void {
  if (send({ type: 'stage', groups: laying.staged, live })) awaitDraft(laying.staged);
}

export function takeBack(make: Maker): void {
  const kept = fitting(laying.staged, make);
  if (kept.length === laying.staged.length) return;
  laying.staged = kept;
  propose(false);
}

export function rearrange(groups: Staged[]): void {
  laying.staged = groups;
  propose(false);
  changed();
}

export function restage(key: number, at: Place, live: boolean): void {
  const group = laying.staged.find(held => held.key === key);
  if (group === undefined) throw new Error(`group ${String(key)} is not staged`);
  group.at = at;
  propose(live);
}

export type Act = (id: number, target: Drop) => boolean;

export function dropWith(act: Act): (id: number, target: Target) => boolean {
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
    const asking = target.kind !== 'table' && target.kind !== 'group' && target.kind !== 'hand';
    const asked = asking && act(id, target);
    if (JSON.stringify(laying.staged) !== before) {
      if (asked) awaitDraft(laying.staged);
      if (!asking) propose(false);
    }
    changed();
    return asked;
  };
}
