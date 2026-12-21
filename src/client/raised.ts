import { store } from './store.ts';

export function raised(shown: HTMLElement, id: number): HTMLElement {
  const drawn = store.drawn;
  if (drawn?.card !== id) return shown;
  shown.classList.add('drawn');
  shown.addEventListener('pointermove', () => { drawn.moved = true; });
  shown.addEventListener('pointerleave', () => {
    if (!drawn.moved) return;
    store.drawn = null;
    shown.classList.remove('drawn');
  });
  return shown;
}

export function keepDrawn(held: readonly number[]): void {
  const card = store.drawn?.card;
  if (typeof card === 'number' && !held.includes(card)) store.drawn = null;
}
