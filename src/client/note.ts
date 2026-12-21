import type { TableView, View } from '../views.ts';
import { element } from './dom.ts';
import { tableCode } from './link.ts';
import { seatStatus } from './seat.ts';
import { OPENING } from '../game/play.ts';
import { stagedPoints } from './intents.ts';
import { holdingTaken, mine, stagedCards, store } from './store.ts';

function playing(view: View, table: TableView): string {
  if (!mine()) return `tocca a ${seatStatus(view, table.turn)}`;
  if (table.phase === 'draw') return 'tocca a te: pesca dal tallone o dal pozzo';
  if (holdingTaken(table) && !stagedCards().some(id => id === table.taken)) return 'usa la carta presa dal pozzo, o rimettila sul pozzo';
  if (store.staged.length === 0) return 'trascina le carte sul tavolo, poi scartane una sul pozzo trascinandola';
  const opened = view.you !== null && table.players[view.you]?.opened === true;
  const progress = opened ? '' : `apertura ${String(stagedPoints())} su ${String(OPENING)} · `;
  return `${progress}si calano quando scarti sul pozzo`;
}

function describe(view: View | null): string {
  if (view === null) return 'connessione al tavolo…';
  const table = view.table;
  if (table === null) {
    if (view.you === null) return 'scegli un nome e siediti';
    return view.seats.length < 2 ? 'manda il link agli amici e aspettali qui, o aggiungi un bot' : 'quando ci siete tutti, inizia la partita';
  }
  if (table.phase === 'scored') return 'mano finita';
  if (table.phase === 'over') return 'partita finita';
  return playing(view, table);
}

export function renderNote(): void {
  const text = tableCode() === null ? '' : store.notice?.text ?? describe(store.view);
  const started = store.view !== null && store.view.table !== null;
  element('note', HTMLParagraphElement).textContent = started ? '' : text;
  element('turn', HTMLParagraphElement).textContent = started ? text : '';
}
