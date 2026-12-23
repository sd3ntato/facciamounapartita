import type { AnyView } from '../views.ts';
import { noticeAbsence } from './absence.ts';
import { previous } from './continuity.ts';
import { milestones } from './milestones.ts';
import { page } from './page.ts';
import { refreshAccount } from './signin.ts';
import { changed, type Notice, store } from './store.ts';
import { disconnected, refused } from './studying.ts';
import { tell } from './visits.ts';

function outdated(notice: Notice, before: AnyView | null, after: AnyView): boolean {
  return !notice.lasting || before?.table?.turn !== after.table?.turn || before?.table?.phase !== after.table?.phase;
}

export function receive(view: AnyView): void {
  const before = store.view;
  noticeAbsence(before, view);
  for (const { kind, detail } of milestones(before, view, page().reached)) tell(kind, detail);
  if (store.notice !== null && outdated(store.notice, before, view)) store.notice = null;
  if (view.table === null && before !== null && before.table !== null) refreshAccount();
  const settled = page().arrive(view, before, previous(before));
  store.view = view;
  changed();
  settled();
}

export function rejected(notice: Notice): void {
  if (notice.lasting) refused(notice.text);
  else disconnected();
  store.notice = notice;
  page().rejected();
  changed();
}
