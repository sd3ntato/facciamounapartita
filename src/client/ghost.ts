import { make } from './dom.ts';
import { face } from './face.ts';
import type { Spot } from './target.ts';
import { changed, store } from './store.ts';

export function raise(ids: readonly number[]): HTMLElement {
  const ghost = make('div', 'ghost', '');
  ghost.append(...ids.map(face));
  document.body.append(ghost);
  store.lifted = ids;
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
  store.lifted = [];
  over?.element.classList.remove('over');
  ghost?.remove();
}
