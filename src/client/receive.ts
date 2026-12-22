import type { Place } from '../game/state.ts';
import type { TableView, View } from '../views.ts';
import { noticeAbsence } from './absence.ts';
import { arrival } from './arrival.ts';
import { previous } from './continuity.ts';
import { deal } from './dealing.ts';
import { dealt } from './dealt.ts';
import { cues } from './cues.ts';
import { departures } from './departure.ts';
import { landings } from './departing.ts';
import { sameHand } from './hands.ts';
import { land } from './landing.ts';
import { groupKey, meldKey, placeOf } from './layout.ts';
import { milestones } from './milestones.ts';
import { refreshAccount } from './signin.ts';
import { changed, mine, type Notice, store } from './store.ts';
import { tell } from './visits.ts';

function adopt(): void {
  const own = mine() ? store.view?.table?.draft ?? [] : [];
  store.staged = own.map(group => ({ key: group.key, cards: [...group.cards], at: group.at }));
  store.keys = Math.max(store.keys, ...own.map(group => group.key + 1));
}

function placed(table: TableView, key: string): Place | null {
  const index = table.melds.findIndex((_, at) => meldKey(at) === key);
  if (index >= 0) return placeOf(table, index);
  return table.draft.find(group => groupKey(group.key) === key)?.at ?? null;
}

function landed(view: View): void {
  const sliding = store.sliding;
  if (sliding === null || sliding.held) return;
  const at = view.table === null ? null : placed(view.table, sliding.key);
  if (at === null || (at.x === sliding.at.x && at.y === sliding.at.y)) store.sliding = null;
}

function outdated(notice: Notice, before: View | null, after: View): boolean {
  return !notice.lasting || before?.table?.turn !== after.table?.turn || before?.table?.phase !== after.table?.phase;
}

export function receive(view: View): void {
  noticeAbsence(store.view, view);
  for (const { kind, detail } of milestones(store.view, view)) tell(kind, detail);
  if (store.notice !== null && outdated(store.notice, store.view, view)) store.notice = null;
  if (view.table === null && store.view !== null && store.view.table !== null) refreshAccount();
  const before = previous(store.view);
  const arrived = arrival(before?.table ?? null, view.table);
  if (arrived?.seat === view.you) store.drawn = { card: arrived.card, moved: false };
  else if (view.table?.turn !== view.you) store.drawn = null;
  const after = landings(departures(before, view), cues(before, view));
  const held = store.view?.table ?? null;
  if (held === null || view.table === null || !sameHand(held, view.table)) store.arranged = null;
  const fresh = dealt(held, view.table);
  store.view = view;
  landed(view);
  adopt();
  changed();
  if (fresh && view.table !== null) deal(view.table, view.you);
  if (arrived !== null) land(arrived, view);
  after();
}

export function rejected(notice: Notice): void {
  store.notice = notice;
  if (store.sliding?.held === false) store.sliding = null;
  adopt();
  changed();
}
