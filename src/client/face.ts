import { make } from './dom.ts';
import { page } from './page.ts';

const kept = new Map<string, HTMLImageElement>();

export function keepFaces(): void {
  const { deck, picture } = page();
  for (const { id } of deck) {
    const { src } = picture(id);
    if (kept.has(src)) continue;
    const image = make('img', '', '');
    image.fetchPriority = 'low';
    image.src = src;
    kept.set(src, image);
  }
}

export function face(id: number): HTMLSpanElement {
  const { src, alt } = page().picture(id);
  const image = make('img', '', '');
  image.draggable = false;
  image.decoding = 'sync';
  image.fetchPriority = 'high';
  image.src = src;
  image.alt = alt;
  const shown = make('span', 'card', '');
  shown.dataset.card = String(id);
  shown.append(image);
  return shown;
}

export function back(): HTMLSpanElement {
  return make('span', 'back', '');
}
