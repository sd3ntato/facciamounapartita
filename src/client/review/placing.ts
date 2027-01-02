import type { AnyTable, AnyView } from '../../views.ts';
import { breakContinuity } from '../continuity.ts';
import { show } from '../dom.ts';
import { page } from '../page.ts';
import { endRests, keepRests } from '../resting.ts';
import { changed, store } from '../store.ts';

export function lock(locked: boolean): void {
  document.body.classList.toggle('locked', locked);
}

export function panel(id: 'review-panel' | 'lesson-panel', open: boolean): void {
  document.body.classList.toggle('paneled', open);
  lock(open);
  show(id, open);
}

export function placeTable(seen: AnyView, table: AnyTable, moving: boolean): void {
  const before = moving ? store.view : null;
  const view: AnyView = { ...seen, table, past: null };
  if (!moving) breakContinuity();
  const settled = page().arrive(view, store.view, before);
  store.view = view;
  if (moving) keepRests(view);
  else endRests();
  changed();
  settled();
}
