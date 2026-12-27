import type { GameName } from '../game/rules.ts';
import type { AnyView } from '../views.ts';
import { element } from './dom.ts';
import { hint } from './hinting.ts';
import { tableCode } from './link.ts';
import { listed } from './listing.ts';
import { page } from './page.ts';
import { store } from './store.ts';

const EVEN: readonly GameName[] = ['burraco', 'tressette', 'tressette-a-perdere'];

export function startable(view: AnyView): boolean {
  return view.seats.length >= 2 && (!EVEN.includes(page().game) || view.seats.length % 2 === 0);
}

function missing(view: AnyView): string {
  const names = view.seats.filter((seat, index) => !seat.online && index !== view.you).map(({ name }) => name);
  if (names.length === 0) return '';
  return names.length === 1 ? `${listed(names)} ora non c’è: aspetta che torni, o inizia così` : `${listed(names)} ora non ci sono: aspetta che tornino, o inizia così`;
}

function describe(view: AnyView | null): string {
  if (view === null) return 'connessione al tavolo…';
  if (view.table !== null) return `${view.you === null ? 'stai guardando · ' : ''}${hint()?.text ?? page().note(view, view.table)}`;
  const { length } = view.seats;
  if (view.you === null) return length < view.size ? 'scegli un nome e siediti' : 'il tavolo è pieno';
  if (length < 2) return 'manda il link agli amici e aspettali qui, o aggiungi un bot';
  if (!startable(view)) return `siete ${String(length)} su ${String(view.size)}: aspettate il quarto, o aggiungete un bot`;
  const absence = missing(view);
  if (absence !== '') return absence;
  return length < view.size ? `siete ${String(length)} su ${String(view.size)}: aspettate gli altri, o iniziate così` : 'ci siete tutti, inizia la partita';
}

export function renderNote(): void {
  const text = tableCode() === null ? '' : store.notice?.text ?? describe(store.view);
  const started = store.view !== null && store.view.table !== null;
  element('note', HTMLParagraphElement).textContent = started ? '' : text;
  element('turn', HTMLParagraphElement).textContent = started ? text : '';
}
