import { make } from '../dom.ts';
import { shift } from '../motion.ts';
import { picture } from '../neapolitan.ts';
import { offset } from '../offset.ts';

const GLIDE = 220;

function faceOf(id: number): string {
  return `/${picture(id).src}`;
}

export function drawn(id: number): HTMLImageElement {
  const { alt } = picture(id);
  const image = make('img', '', '');
  image.src = faceOf(id);
  image.alt = alt;
  image.width = 300;
  image.height = 484;
  image.draggable = false;
  return image;
}

export function cardButtons(): (id: number) => HTMLButtonElement {
  const cards = new Map<number, HTMLButtonElement>();
  return id => {
    const known = cards.get(id);
    if (known !== undefined) {
      const image = known.querySelector('img');
      if (image !== null && image.getAttribute('src') !== faceOf(id)) image.src = faceOf(id);
      return known;
    }
    const card = make('button', 'card', '');
    card.type = 'button';
    card.append(drawn(id));
    cards.set(id, card);
    return card;
  };
}

export function glide(item: HTMLElement, from: DOMRect): void {
  const start = offset(item, from);
  if (start === null) return;
  item.classList.add('gliding');
  const flight = shift(item, start, GLIDE, 'ease-out', 'glide');
  if (flight === null) item.classList.remove('gliding');
  else flight.addEventListener('finish', () => { item.classList.remove('gliding'); });
}
