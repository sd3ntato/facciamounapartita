import { renderActions } from './actions.ts';
import { renderBoard } from './board.ts';
import { show } from './dom.ts';
import { renderHand } from './hand.ts';
import { tableCode } from './link.ts';
import { renderNote } from './note.ts';
import { renderOutcome } from './outcome.ts';
import { renderPlayers, renderWaiting } from './players.ts';
import { mine, store } from './store.ts';

export function paint(): void {
  const view = store.view;
  const table = view?.table ?? null;
  show('home', tableCode() === null);
  show('lobby', view !== null && table === null);
  show('game', table !== null);
  renderNote();
  if (view === null) return;
  if (table === null) {
    renderWaiting(view);
    show('sit', view.you === null);
    show('start', view.you !== null && view.seats.length >= 2);
    return;
  }
  renderPlayers(view, table);
  renderBoard(table, mine());
  renderOutcome(view, table);
  renderHand(table);
  renderActions(view, table, mine());
}
