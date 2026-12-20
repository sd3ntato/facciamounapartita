import type { TableView, View } from '../protocol.ts';
import { element } from './dom.ts';
import { groups, stagedPoints } from './intents.ts';
import { holdingTaken, store } from './store.ts';

function button(id: string): HTMLButtonElement {
  return element(id, HTMLButtonElement);
}

export function renderActions(view: View, table: TableView, mine: boolean): void {
  const playing = mine && table.phase === 'play';
  const opened = view.you !== null && table.players[view.you]?.opened === true;
  button('group').disabled = store.selected.size === 0;
  const lay = button('lay');
  lay.disabled = !playing || groups().length === 0;
  lay.textContent = opened ? 'cala' : `apri · ${String(stagedPoints())} punti`;
  button('throw').disabled = !playing || store.selected.size !== 1;
  button('undo').hidden = !playing || !holdingTaken(table);
  button('order').textContent = store.order === 'suit' ? 'ordina per valore' : 'ordina per seme';
  element('actions', HTMLElement).hidden = view.you === null || table.phase === 'scored' || table.phase === 'over';
}
