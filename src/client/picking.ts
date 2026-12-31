import { element } from './dom.ts';
import { changed } from './store.ts';

let picked: readonly number[] = [];

export function pickedCards(): readonly number[] {
  return picked;
}

export function forgetPicked(): void {
  picked = [];
}

export function keepPicked(hand: readonly number[] | null, picking: boolean): void {
  picked = picking ? picked.filter(id => hand?.includes(id) === true) : [];
}

export function toggle(id: number, most: number): void {
  if (picked.includes(id)) picked = picked.filter(other => other !== id);
  else if (picked.length < most) picked = [...picked, id];
  changed();
}

export function pickAlso(id: number, most: number): void {
  if (!picked.includes(id)) picked = [...picked, id].slice(-most);
}

export function renderPicked(): void {
  for (const shown of element('hand', HTMLElement).querySelectorAll<HTMLElement>('.card')) {
    const chosen = picked.includes(Number(shown.dataset.card));
    shown.classList.toggle('picked', chosen);
    shown.role = 'button';
    shown.ariaPressed = String(chosen);
  }
}
