import type { AnyView } from '../views.ts';
import { element } from './dom.ts';
import { tableCode } from './link.ts';
import { page } from './page.ts';
import { store } from './store.ts';

function describe(view: AnyView | null): string {
  if (view === null) return 'connessione al tavolo…';
  if (view.table !== null) return `${view.you === null ? 'stai guardando · ' : ''}${page().note(view, view.table)}`;
  if (view.you === null) return 'scegli un nome e siediti';
  const { length } = view.seats;
  if (length < 2) return 'manda il link agli amici e aspettali qui, o aggiungi un bot';
  return length < view.size ? `siete ${String(length)} su ${String(view.size)}: aspettate gli altri, o iniziate così` : 'ci siete tutti, inizia la partita';
}

export function renderNote(): void {
  const text = tableCode() === null ? '' : store.notice?.text ?? describe(store.view);
  const started = store.view !== null && store.view.table !== null;
  element('note', HTMLParagraphElement).textContent = started ? '' : text;
  element('turn', HTMLParagraphElement).textContent = started ? text : '';
}
