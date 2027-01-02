import { seatsOf } from '../game/seating.ts';
import type { AnyTable, AnyView } from '../views.ts';
import { element } from './dom.ts';
import { hint } from './hinting.ts';
import { tableCode } from './link.ts';
import { listed } from './listing.ts';
import { shake } from './motion.ts';
import { isNews, QUIET, type Told, YOURS } from './news.ts';
import { page } from './page.ts';
import { store } from './store.ts';

let told: Told | null = null;

export function startable(view: AnyView): boolean {
  const seats: readonly number[] = seatsOf(page().game);
  return seats.includes(view.seats.length);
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
  if (!startable(view)) return `siete ${String(length)} su ${String(view.size)}: ${view.size - length === 1 ? 'ne manca uno, aspettatelo o aggiungete un bot' : 'aspettate gli altri, o aggiungete dei bot'}`;
  const absence = missing(view);
  if (absence !== '') return absence;
  return length < view.size ? `siete ${String(length)} su ${String(view.size)}: aspettate gli altri, o iniziate così` : 'ci siete tutti, inizia la partita';
}

function sceneOf({ you }: AnyView, table: AnyTable): string {
  if (store.notice !== null) return YOURS;
  const { turn } = page().look(table);
  if (table.outcome !== null || (turn !== null && turn !== you)) return QUIET;
  return turn === null ? table.phase : YOURS;
}

export function insist(): void {
  shake(element('turn', HTMLParagraphElement));
}

export function renderNote(): void {
  const { view, notice } = store;
  const text = tableCode() === null ? '' : notice?.text ?? describe(view);
  const table = view?.table ?? null;
  const now = view === null || table === null ? null : { text, scene: sceneOf(view, table) };
  const line = element('turn', HTMLParagraphElement);
  element('note', HTMLParagraphElement).textContent = now === null ? text : '';
  line.textContent = now === null ? '' : text;
  if (now !== null && isNews(told, now)) shake(line);
  told = now;
}
