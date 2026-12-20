import { makeMeld, swapJoker } from '../game/combine.ts';
import { type Meld, meldPoints } from '../game/meld.ts';
import { send } from './channel.ts';
import { changed, store } from './store.ts';

export function toggle(id: number): void {
  if (!store.selected.delete(id)) store.selected.add(id);
  changed();
}

export function stage(): void {
  store.staged.push([...store.selected]);
  store.selected.clear();
  changed();
}

export function unstage(index: number): void {
  store.staged.splice(index, 1);
  changed();
}

export function groups(): number[][] {
  return store.selected.size === 0 ? store.staged : [...store.staged, [...store.selected]];
}

export function stagedPoints(): number {
  return groups().reduce((total, group) => {
    const laid = makeMeld(group);
    return total + (laid === null ? 0 : meldPoints(laid));
  }, 0);
}

export function lay(): void {
  send({ type: 'meld', groups: groups() });
}

export function touch(laid: Meld, index: number): void {
  const picked = [...store.selected];
  const [only] = picked;
  if (only === undefined) return;
  if (picked.length === 1 && swapJoker(laid, only) !== null) send({ type: 'swap', meld: index, card: only });
  else send({ type: 'attach', meld: index, cards: picked });
}

export function throwAway(): void {
  const [only] = store.selected;
  if (only !== undefined && store.selected.size === 1) send({ type: 'discard', card: only });
}
