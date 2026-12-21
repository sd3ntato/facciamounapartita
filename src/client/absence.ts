import type { View } from '../views.ts';
import { element } from './dom.ts';

function absent(view: View | null): number[] {
  const table = view?.table ?? null;
  if (view === null || table === null || table.phase === 'over') return [];
  return view.seats.flatMap((seat, index) => seat.online || index === view.you ? [] : [index]);
}

function message(view: View, gone: readonly number[]): string {
  const names = view.seats.filter((_, index) => gone.includes(index)).map(seat => seat.name);
  const listed = names.length === 1 ? names.join('') : `${names.slice(0, -1).join(', ')} e ${names.slice(-1).join('')}`;
  return names.length === 1
    ? `${listed} ha lasciato il tavolo: la partita aspetta che torni.`
    : `${listed} hanno lasciato il tavolo: la partita aspetta che tornino.`;
}

export function noticeAbsence(before: View | null, after: View): void {
  const dialog = element('absent', HTMLDialogElement);
  const gone = absent(after);
  if (gone.length === 0) {
    dialog.close();
    return;
  }
  element('absent-text', HTMLParagraphElement).textContent = message(after, gone);
  const earlier = absent(before);
  if (!dialog.open && gone.some(index => !earlier.includes(index))) dialog.showModal();
}

export function wireAbsence(): void {
  element('absent-ok', HTMLButtonElement).addEventListener('click', () => { element('absent', HTMLDialogElement).close(); });
}
