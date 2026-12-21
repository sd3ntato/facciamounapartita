import { entry } from '../game/errors.ts';
import type { View } from '../views.ts';
import { send } from './channel.ts';
import { element } from './dom.ts';
import { store } from './store.ts';

const GRACE = 5000;
const AGAIN = 60_000;

function absent(view: View | null): number[] {
  const table = view?.table ?? null;
  if (view === null || view.you === null || table === null || table.phase === 'over' || entry(table.players, view.you, 'player').out) return [];
  return view.seats.flatMap((seat, index) => seat.online || index === view.you || entry(table.players, index, 'player').out ? [] : [index]);
}

function message(view: View, gone: readonly number[]): string {
  const names = view.seats.filter((_, index) => gone.includes(index)).map(seat => seat.name);
  const listed = names.length === 1 ? names.join('') : `${names.slice(0, -1).join(', ')} e ${names.slice(-1).join('')}`;
  return names.length === 1
    ? `${listed} ha lasciato il tavolo: la partita aspetta che torni.`
    : `${listed} hanno lasciato il tavolo: la partita aspetta che tornino.`;
}

function reveal(fresh: readonly number[]): void {
  const dialog = element('absent', HTMLDialogElement);
  if (!dialog.open && absent(store.view).some(index => fresh.includes(index))) dialog.showModal();
}

export function noticeAbsence(before: View | null, after: View): void {
  const gone = absent(after);
  if (gone.length === 0) {
    element('absent', HTMLDialogElement).close();
    return;
  }
  element('absent-text', HTMLParagraphElement).textContent = message(after, gone);
  const earlier = absent(before);
  const fresh = gone.filter(index => !earlier.includes(index));
  if (fresh.length > 0) setTimeout(() => { reveal(fresh); }, GRACE);
}

export function wireAbsence(): void {
  element('absent-ok', HTMLButtonElement).addEventListener('click', () => {
    element('absent', HTMLDialogElement).close();
    const waited = absent(store.view);
    setTimeout(() => { reveal(waited); }, AGAIN);
  });
  element('absent-bot', HTMLButtonElement).addEventListener('click', () => {
    element('absent', HTMLDialogElement).close();
    send({ type: 'cover' });
  });
}
