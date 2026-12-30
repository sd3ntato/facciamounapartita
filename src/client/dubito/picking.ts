import type { TableView } from '../../dubito/table.ts';
import { MOST } from '../../dubito/moves.ts';
import { answer } from '../answering.ts';
import { element } from '../dom.ts';
import { changed, mine, shownTable } from '../store.ts';
import { tableOf } from '../tables.ts';

let picked: readonly number[] = [];

export function pickedCards(): readonly number[] {
  return picked;
}

export function keepPicked({ hand, phase }: TableView): void {
  picked = phase === 'over' ? [] : picked.filter(id => hand?.includes(id) === true);
}

export function canLay(): boolean {
  const table = shownTable();
  return table !== null && tableOf('dubito', table).phase === 'play' && mine();
}

export function toggle(id: number): void {
  if (picked.includes(id)) picked = picked.filter(other => other !== id);
  else if (picked.length < MOST) picked = [...picked, id];
  changed();
}

export function layPicked(): void {
  if (canLay() && picked.length > 0) answer({ type: 'claim', cards: picked });
}

export function layWith(id: number): void {
  if (!picked.includes(id)) picked = [...picked, id].slice(-MOST);
  layPicked();
  changed();
}

export function renderPicked(): void {
  for (const shown of element('hand', HTMLElement).querySelectorAll<HTMLElement>('.card')) {
    const chosen = picked.includes(Number(shown.dataset.card));
    shown.classList.toggle('picked', chosen);
    shown.role = 'button';
    shown.ariaPressed = String(chosen);
  }
}
