import { make } from '../dom.ts';
import { still } from '../motion.ts';
import { GLIDE } from './cards.ts';

const WAVE = 34;
const RIPPLE = 320;
const GAP = 48;
const FLIGHT = 460;
const THUMP = 420;
const SPARK = 750;
const SPARKS = 12;
const REACH = 76;
const FALL = 16;
const TILT = 0.35;
const CHEER = 110;

export type Boxes = ReadonlyMap<HTMLElement, DOMRect>;

export interface Pile {
  readonly king: HTMLElement;
  readonly symbol: string;
  readonly red: boolean;
}

export interface Finish {
  readonly piles: readonly Pile[];
  readonly runs: readonly (readonly HTMLElement[])[];
  readonly lain: Boxes;
  readonly starts: Boxes;
  readonly won: boolean;
}

let layer: HTMLElement | null = null;

export function calm(): void {
  layer?.remove();
  layer = null;
}

export function boxesOf(cards: readonly HTMLElement[]): Boxes {
  return new Map(cards.map(card => [card, card.getBoundingClientRect()]));
}

function across(x: number): string {
  return `translateX(${String(x)}px)`;
}

function down(y: number): string {
  return `translateY(${String(y)}px)`;
}

function boxOf(boxes: Boxes, card: HTMLElement): DOMRect {
  const box = boxes.get(card);
  if (box === undefined) throw new Error('a finished card was lying nowhere');
  return box;
}

function copyOf(card: HTMLElement, { left, top }: DOMRect): HTMLElement {
  const copy = card.querySelector('img')?.cloneNode();
  if (!(copy instanceof HTMLElement)) throw new Error('a finished card has no drawing');
  copy.style.left = `${String(left)}px`;
  copy.style.top = `${String(top)}px`;
  return copy;
}

function spark(place: HTMLElement, { symbol, red }: Pile, { left, top, width, height }: DOMRect, angle: number, reach: number, delay: number): void {
  const item = make('span', red ? 'spark red' : 'spark', symbol);
  item.style.left = `${String(left + width / 2)}px`;
  item.style.top = `${String(top + height / 2)}px`;
  const [x, y] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
  place.append(item);
  item.animate([
    { transform: 'translate(-50%, -50%) scale(.3)', opacity: 0 },
    { transform: `translate(-50%, -50%) translate(${String(x * 0.8)}px, ${String(y * 0.8)}px) scale(1.2)`, opacity: 1, offset: 0.35 },
    { transform: `translate(-50%, -50%) translate(${String(x)}px, ${String(y + FALL)}px) scale(.7)`, opacity: 0 },
  ], { duration: SPARK, delay, easing: 'cubic-bezier(.15,.7,.3,1)', fill: 'both' });
}

function burst(place: HTMLElement, pile: Pile, delay: number): void {
  const box = pile.king.getBoundingClientRect();
  for (let index = 0; index < SPARKS; index += 1) spark(place, pile, box, (index / SPARKS) * 2 * Math.PI, index % 2 === 0 ? REACH : REACH * 0.68, delay);
}

function thump(king: HTMLElement, delay: number): void {
  king.animate([
    { transform: 'scale(1)', boxShadow: '0 0 0 0 color-mix(in srgb, var(--mark) 40%, transparent)' },
    { transform: 'scale(1.16)', offset: 0.3 },
    { transform: 'scale(.97)', offset: 0.65 },
    { transform: 'none', boxShadow: '0 0 0 16px transparent' },
  ], { duration: THUMP, delay, easing: 'ease-out' });
}

function gather(place: HTMLElement, cards: readonly HTMLElement[], pile: Pile, { lain, starts }: Pick<Finish, 'lain' | 'starts'>): number {
  const home = pile.king.getBoundingClientRect();
  const leaving = GLIDE + (cards.length - 1) * WAVE + RIPPLE / 2;
  cards.forEach((card, index) => {
    const box = boxOf(lain, card);
    const copy = copyOf(card, box);
    place.append(copy);
    const start = starts.get(card);
    if (start !== undefined) copy.animate({ transform: [`${across(start.left - box.left)} ${down(start.top - box.top)}`, 'none'] }, { duration: GLIDE, easing: 'ease-out', composite: 'add' });
    copy.animate({ transform: ['none', 'translateY(-12px) scale(1.1)', 'none'] }, { duration: RIPPLE, delay: GLIDE + index * WAVE, easing: 'ease-in-out', composite: 'add' });
    for (const angle of [-TILT, Math.PI + TILT]) spark(place, pile, box, angle, box.width, GLIDE + index * WAVE + RIPPLE / 3);
    const order = cards.length - 1 - index;
    const timing = { duration: FLIGHT, delay: leaving + order * GAP, fill: 'forwards', composite: 'add' } as const;
    copy.animate({ transform: ['none', across(home.left - box.left)], zIndex: [order + 1, order + 1] }, { ...timing, easing: 'ease-in-out' });
    copy.animate({ transform: ['none', down(home.top - box.top)] }, { ...timing, easing: 'cubic-bezier(.5,-.35,.6,1)' });
  });
  return leaving + (cards.length - 1) * GAP + FLIGHT;
}

function welcome(place: HTMLElement, pile: Pile, delay: number): void {
  thump(pile.king, delay);
  burst(place, pile, delay);
}

export function celebrate(table: HTMLElement, { piles, runs, lain, starts, won }: Finish): number {
  if (still()) return 0;
  calm();
  const place = make('div', 'finishing', '');
  place.setAttribute('aria-hidden', 'true');
  table.append(place);
  layer = place;
  const landed = runs.map((cards, index) => {
    const pile = piles[piles.length - runs.length + index];
    if (pile === undefined) throw new Error('a finished run has no pile');
    const at = gather(place, cards, pile, { lain, starts });
    pile.king.animate({ visibility: ['hidden', 'hidden'] }, { duration: at });
    welcome(place, pile, at);
    return at;
  });
  const end = Math.max(...landed);
  for (const copy of place.querySelectorAll('img')) copy.animate({ visibility: ['hidden', 'hidden'] }, { duration: 1, delay: end, fill: 'forwards' });
  const over = end + THUMP;
  if (won) piles.forEach((pile, index) => { welcome(place, pile, over + index * CHEER); });
  void Promise.all(place.getAnimations({ subtree: true }).map(({ finished }) => finished)).then(() => { place.remove(); }, () => undefined);
  return over;
}
