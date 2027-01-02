import { make } from '../dom.ts';
import { still } from '../motion.ts';

const GAP = 45;
const FALL = 1700;
const PEAK = 0.38;
const LOOK = 500;
const SWAY = 0.55;
const TURN = 260;

export interface Applause {
  readonly cards: readonly HTMLImageElement[];
  readonly from: readonly Element[];
  readonly delay: number;
}

function toss(card: HTMLImageElement, { left, top, width, height }: DOMRect, delay: number): Animation {
  const centre = left + width / 2;
  const start = Math.min(top + height / 2, innerHeight);
  card.style.left = `${String(centre)}px`;
  card.style.top = `${String(start)}px`;
  const rise = start * (0.45 + Math.random() * 0.5);
  const drop = innerHeight - start + 2 * card.offsetHeight;
  const sway = innerWidth / 2 - centre + (Math.random() * 2 - 1) * innerWidth * SWAY;
  const timing = { duration: FALL, delay, fill: 'both', composite: 'add' } as const;
  card.animate({ transform: ['translateX(0)', `translateX(${String(sway)}px)`], visibility: ['visible', 'visible'] }, timing);
  card.animate({ visibility: ['hidden', 'hidden'] }, { duration: delay });
  card.animate([
    { transform: 'translateY(0)', easing: 'cubic-bezier(.2,.65,.5,1)' },
    { transform: `translateY(${String(-rise)}px)`, offset: PEAK, easing: 'cubic-bezier(.5,0,.85,.5)' },
    { transform: `translateY(${String(drop)}px)` },
  ], timing);
  return card.animate({ transform: ['rotate(0deg)', `rotate(${String((Math.random() * 2 - 1) * TURN)}deg)`] }, timing);
}

export function applaud(reveal: () => void, { cards, from, delay }: Applause): void {
  if (still()) {
    reveal();
    return;
  }
  const sky = make('div', 'applause', '');
  sky.setAttribute('aria-hidden', 'true');
  sky.append(...cards);
  document.body.append(sky);
  const boxes = from.map(place => place.getBoundingClientRect());
  const tosses = cards.map((card, index) => {
    const box = boxes[index % boxes.length];
    if (box === undefined) throw new Error('the cards have nowhere to jump from');
    return toss(card, box, delay + index * GAP).finished;
  });
  void Promise.all(tosses).then(() => { sky.remove(); });
  setTimeout(reveal, delay + cards.length * GAP + LOOK);
}
