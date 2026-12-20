import { face } from './face.ts';
import type { Spot } from './spots.ts';
import { changed, store } from './store.ts';

export function raise(id: number): HTMLElement {
  const ghost = face(id, null);
  ghost.classList.add('ghost');
  document.body.append(ghost);
  store.lifted = id;
  changed();
  return ghost;
}

export function hover(ghost: HTMLElement, x: number, y: number, before: Spot | null, now: Spot | null): void {
  ghost.style.transform = `translate(${String(x)}px, ${String(y)}px)`;
  before?.element.classList.remove('over');
  now?.element.classList.add('over');
}

export function lower(ghost: HTMLElement | null, over: Spot | null): void {
  store.lifted = null;
  over?.element.classList.remove('over');
  ghost?.remove();
}
