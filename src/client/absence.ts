import { entry } from '../game/errors.ts';
import type { AnyView } from '../views.ts';
import { send } from './channel.ts';
import { element, show } from './dom.ts';
import { listed } from './listing.ts';
import { page } from './page.ts';
import { store } from './store.ts';

const GRACE = 30_000;
const AGAIN = 60_000;

const timers = new Map<number, ReturnType<typeof setTimeout>>();

function absent(view: AnyView | null): number[] {
  const table = view?.table ?? null;
  if (view === null || view.you === null || table === null) return [];
  const { over, places } = page().look(table);
  if (over || entry(places, view.you, 'player').out) return [];
  return view.seats.flatMap((seat, index) => seat.online || index === view.you || entry(places, index, 'player').out ? [] : [index]);
}

function message(view: AnyView, gone: readonly number[]): string {
  const names = view.seats.filter((_, index) => gone.includes(index)).map(seat => seat.name);
  if (view.cup !== null) return `${listed(names)} ha lasciato il tavolo: se dopo dieci minuti non è tornato, passi tu dalla pagina del torneo.`;
  return names.length === 1
    ? `${listed(names)} ha lasciato il tavolo: la partita aspetta che torni.`
    : `${listed(names)} hanno lasciato il tavolo: la partita aspetta che tornino.`;
}

function reveal(seat: number): void {
  const dialog = element('absent', HTMLDialogElement);
  if (!dialog.open && absent(store.view).includes(seat)) dialog.showModal();
}

function remind(seat: number, delay: number): void {
  clearTimeout(timers.get(seat));
  timers.set(seat, setTimeout(() => { reveal(seat); }, delay));
}

export function noticeAbsence(before: AnyView | null, after: AnyView): void {
  const gone = absent(after);
  for (const [seat, timer] of timers) if (!gone.includes(seat)) {
    clearTimeout(timer);
    timers.delete(seat);
  }
  if (gone.length === 0) {
    element('absent', HTMLDialogElement).close();
    return;
  }
  show('absent-bot', after.cup === null);
  element('absent-text', HTMLParagraphElement).textContent = message(after, gone);
  const earlier = absent(before);
  for (const seat of gone) if (!earlier.includes(seat)) remind(seat, GRACE);
}

function wait(): void {
  for (const seat of absent(store.view)) remind(seat, AGAIN);
}

export function wireAbsence(): void {
  element('absent', HTMLDialogElement).addEventListener('cancel', wait);
  element('absent-ok', HTMLButtonElement).addEventListener('click', () => {
    element('absent', HTMLDialogElement).close();
    wait();
  });
  element('absent-bot', HTMLButtonElement).addEventListener('click', () => {
    element('absent', HTMLDialogElement).close();
    send({ type: 'cover' });
  });
}
