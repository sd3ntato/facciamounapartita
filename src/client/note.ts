import type { TableView, View } from '../protocol.ts';
import { element } from './dom.ts';
import { tableCode } from './link.ts';
import { seatName } from './players.ts';
import { holdingTaken, mine, store } from './store.ts';

function playing(view: View, table: TableView): string {
  if (!mine()) return `tocca a ${seatName(view, table.turn)}`;
  if (table.phase === 'draw') return 'tocca a te: pesca dal tallone o prendi dal pozzo';
  if (holdingTaken(table)) return 'usa la carta presa dal pozzo, oppure rimettila';
  return 'seleziona le carte: gruppo e cala, tocca una combinazione per attaccare, oppure scarta';
}

function describe(view: View | null): string {
  if (view === null) return 'connessione al tavolo…';
  const table = view.table;
  if (table === null) {
    if (view.you === null) return 'scegli un nome e siediti';
    return view.seats.length < 2 ? 'manda il link agli amici e aspettali qui' : 'quando ci siete tutti, inizia la partita';
  }
  if (table.phase === 'scored') return 'mano finita';
  if (table.phase === 'over') return 'partita finita';
  return playing(view, table);
}

export function renderNote(): void {
  const away = tableCode() === null;
  element('note', HTMLParagraphElement).textContent = away ? '' : store.notice ?? describe(store.view);
}
