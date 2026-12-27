import { make } from '../dom.ts';
import { shift } from '../motion.ts';
import { picture } from '../neapolitan.ts';
import { offset } from '../offset.ts';

const GLIDE = 220;

export function drawn(id: number): HTMLImageElement {
  const { src, alt } = picture(id);
  const image = make('img', '', '');
  image.src = `/${src}`;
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
    if (known !== undefined) return known;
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
