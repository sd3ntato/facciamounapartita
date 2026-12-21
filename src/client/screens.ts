import { renderBoard } from './board.ts';
import { element, show } from './dom.ts';
import { renderHand } from './hand.ts';
import { tableCode } from './link.ts';
import { lastTable } from './memory.ts';
import { renderNote } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { renderPlayers, renderWaiting } from './players.ts';
import { mine, store } from './store.ts';
import { usePointer } from './cursors.ts';

export function paint(): void {
  const view = store.view;
  const table = view?.table ?? null;
  show('home', tableCode() === null);
  show('leave', tableCode() !== null);
  show('return', tableCode() === null && lastTable() !== null);
  show('lobby', view !== null && table === null);
  show('game', table !== null);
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
    show('start', view.you !== null && view.seats.length >= 2);
    return;
  }
  usePointer(view.you);
  renderPlayers(view, table);
  renderBoard(table, mine(), view.you !== null);
  renderOutcome(view, table);
  renderHand(table);
  show('hand', view.you !== null);
  element('dock', HTMLElement).classList.toggle('watching', view.you === null);
  show('order', view.you !== null);
  show('sound', true);
}
