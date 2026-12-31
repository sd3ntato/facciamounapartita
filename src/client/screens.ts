import { atChallenge } from './challenging.ts';
import { element, show } from './dom.ts';
import { fitHelp } from './help.ts';
import { renderHint } from './hinting.ts';
import { lessonAsked, tableCode } from './link.ts';
import { lastTable } from './memory.ts';
import { renderNote, startable } from './note.ts';
import { renderPlayers, renderWaiting } from './players.ts';
import { page } from './page.ts';
import { store } from './store.ts';
import { renderUndo } from './undoing.ts';
import { usePointer } from './cursors.ts';

export function paint(): void {
  const view = store.view;
  const table = view?.table ?? null;
  show('home', tableCode() === null && lessonAsked() === null);
  show('leave', tableCode() !== null);
  const last = tableCode() === null ? lastTable() : null;
  show('return', last !== null && !atChallenge(last));
  show('lobby', view !== null && table === null);
  show('game', table !== null);
  show('aside', table !== null);
  show('account', table === null);
  show('note', tableCode() !== null && table === null);
  renderNote();
  if (view === null) return;
  if (table === null) {
    show('order', false);
    show('sound', false);
    renderWaiting(view);
    show('sit', view.you === null);
    show('bot', view.you !== null && view.seats.length < view.size);
    show('start', view.you !== null && startable(view));
    return;
  }
  usePointer(view.you);
  fitHelp(view.seats.length);
  renderPlayers(view, table);
  page().paint(view, table);
  renderHint();
  renderUndo();
  show('hand', view.you !== null);
  element('dock', HTMLElement).classList.toggle('watching', view.you === null);
  show('order', view.you !== null);
  show('sound', true);
}
