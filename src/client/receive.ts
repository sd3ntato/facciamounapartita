import type { AnyView } from '../views.ts';
import { noticeAbsence } from './absence.ts';
import { clearTheWay, hideWords } from './bubbles.ts';
import { previous } from './continuity.ts';
import { tellPlayed } from './decking.ts';
import { milestones } from './milestones.ts';
import { insist } from './note.ts';
import { page } from './page.ts';
import { teach } from './primer/teaching.ts';
import { endRests, keepRests } from './resting.ts';
import { retreat } from './retreat.ts';
import { refreshAccount } from './signin.ts';
import { changed, mine, type Notice, shownTable, store } from './store.ts';
import { follow, wentBack } from './trail.ts';
import { forgetUndo } from './undoing.ts';
import { send } from './visits.ts';

function outdated(notice: Notice, before: AnyView | null, after: AnyView): boolean {
  if (!notice.lasting || before === null) return true;
  return before.seats.length !== after.seats.length || before.table?.turn !== after.table?.turn || before.table?.phase !== after.table?.phase;
}

export function receive(view: AnyView): void {
  const before = store.view;
  noticeAbsence(before, view);
  for (const { kind, detail, people } of milestones(before, view, page().reached)) {
    send(kind, detail, people);
    if (kind === 'started') tellPlayed();
  }
  if (store.notice !== null && outdated(store.notice, before, view)) store.notice = null;
  if (view.table === null && before !== null && before.table !== null) refreshAccount();
  const last = previous(before);
  const goingBack = last !== null && wentBack(last, view) ? retreat(last, view) : null;
  if (goingBack === null) follow(last, view);
  else hideWords();
  const settled = page().arrive(view, before, goingBack === null ? last : null);
  store.view = view;
  keepRests(view);
  changed();
  settled();
  goingBack?.();
  clearTheWay(view);
  if (before?.table === null && view.table !== null) teach(view);
}

function tell(notice: Notice | null): void {
  store.notice = notice;
  changed();
  insist();
}

export function rejected(notice: Notice): void {
  forgetUndo();
  endRests();
  page().rejected(notice.text);
  tell(notice);
}

export function denied(): void {
  const table = shownTable();
  const text = table === null || !mine() ? null : page().kept(table);
  tell(text === null ? store.notice : { text, lasting: true });
}
