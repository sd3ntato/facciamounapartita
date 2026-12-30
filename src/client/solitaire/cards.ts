import { make } from '../dom.ts';
import { shift } from '../motion.ts';
import { offset } from '../offset.ts';
import type { Picture } from '../page.ts';

const GLIDE = 220;

export interface Drawing {
  readonly picture: (id: number) => Picture;
  readonly height: number;
}

function dress(image: HTMLImageElement, { src, alt }: Picture): void {
  if (image.getAttribute('src') !== `/${src}`) image.src = `/${src}`;
  image.alt = alt;
}

export function drawn(id: number, { picture, height }: Drawing): HTMLImageElement {
  const image = make('img', '', '');
  dress(image, picture(id));
  image.width = 300;
  image.height = height;
  image.draggable = false;
  return image;
}

export function cardButtons(drawing: Drawing): (id: number) => HTMLButtonElement {
  const cards = new Map<number, HTMLButtonElement>();
  return id => {
    const known = cards.get(id);
    if (known !== undefined) {
      const image = known.querySelector('img');
      if (image !== null) dress(image, drawing.picture(id));
      return known;
    }
    const card = make('button', 'card', '');
    card.type = 'button';
    card.append(drawn(id, drawing));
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
