import type { AnyView } from '../views.ts';
import { noticeAbsence } from './absence.ts';
import { previous } from './continuity.ts';
import { milestones } from './milestones.ts';
import { page } from './page.ts';
import { refreshAccount } from './signin.ts';
import { changed, type Notice, store } from './store.ts';
import { send } from './visits.ts';

function outdated(notice: Notice, before: AnyView | null, after: AnyView): boolean {
  if (!notice.lasting || before === null) return true;
  return before.seats.length !== after.seats.length || before.table?.turn !== after.table?.turn || before.table?.phase !== after.table?.phase;
}

export function receive(view: AnyView): void {
  const before = store.view;
  noticeAbsence(before, view);
  for (const { kind, detail, people } of milestones(before, view, page().reached)) send(kind, detail, people);
  if (store.notice !== null && outdated(store.notice, before, view)) store.notice = null;
  if (view.table === null && before !== null && before.table !== null) refreshAccount();
  const settled = page().arrive(view, before, previous(before));
  store.view = view;
  changed();
  settled();
}

export function rejected(notice: Notice): void {
  page().rejected(notice.text);
  store.notice = notice;
  changed();
}
