import { make } from './dom.ts';
import { face } from './face.ts';
import type { Spot } from './target.ts';
import { changed, store } from './store.ts';

export function held(id: number): HTMLElement {
  const ghost = make('div', 'ghost', '');
  ghost.append(face(id));
  document.body.append(ghost);
  return ghost;
}

export function raise(id: number): HTMLElement {
  const ghost = held(id);
  store.lifted = id;
  changed();
  return ghost;
}

export function carry(ghost: HTMLElement, x: number, y: number): void {
  ghost.style.transform = `translate(${String(x)}px, ${String(y)}px)`;
}

export function highlight(before: Spot | null, now: Spot | null): void {
  before?.element.classList.remove('over');
  now?.element.classList.add('over');
}

export function lower(ghost: HTMLElement | null, over: Spot | null): void {
  store.lifted = null;
  over?.element.classList.remove('over');
  ghost?.remove();
}
