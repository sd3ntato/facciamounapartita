import type { Place } from '../game/state.ts';
import type { TableView, View } from '../views.ts';
import { noticeAbsence } from './absence.ts';
import { groupKey, meldKey } from './layout.ts';
import { changed, mine, store } from './store.ts';

function adopt(): void {
  const own = mine() ? store.view?.table?.draft ?? [] : [];
  store.staged = own.map(group => ({ key: group.key, cards: [...group.cards], at: group.at }));
  store.keys = Math.max(store.keys, ...own.map(group => group.key + 1));
}

function placed(table: TableView, key: string): Place | null {
  const index = table.melds.findIndex((_, at) => meldKey(at) === key);
  if (index >= 0) return table.places[String(index)] ?? null;
  return table.draft.find(group => groupKey(group.key) === key)?.at ?? null;
}

function landed(view: View): void {
  const sliding = store.sliding;
  if (sliding === null || sliding.held) return;
  const at = view.table === null ? null : placed(view.table, sliding.key);
  if (at === null || (at.x === sliding.at.x && at.y === sliding.at.y)) store.sliding = null;
}

export function receive(view: View): void {
  noticeAbsence(store.view, view);
  store.view = view;
  store.notice = null;
  landed(view);
  adopt();
  changed();
}

export function rejected(message: string): void {
  store.notice = message;
  if (store.sliding?.held === false) store.sliding = null;
  adopt();
  changed();
}
