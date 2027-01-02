import { shuffled } from '../../game/random.ts';
import type { Choice } from '../../review/report.ts';
import { uncovered } from '../covered.ts';
import { make } from '../dom.ts';
import { seatsTaken } from '../memory.ts';
import { still } from '../motion.ts';
import { waiting } from '../pacing.ts';

type Gesture = 'table' | 'pile' | 'stock' | 'cards' | 'swap';

interface Point {
  readonly x: number;
  readonly y: number;
}

const GESTURES: Readonly<Record<string, Gesture>> = { throw: 'table', lay: 'table', open: 'table', stage: 'table', discard: 'pile', draw: 'stock', take: 'stock', give: 'cards', bury: 'cards', claim: 'cards', barter: 'swap' };
const HAND = '#hand .card:not(.barred)';
const TAPPED: Readonly<Record<'stock' | 'swap', readonly string[]>> = { stock: ['#stock .back', '#pile > :first-child'], swap: [HAND, '#monte .card'] };
const MOST = 3;
const KEY = 'gesto-';
const PAUSE = 500;
const DRAG = 1700;
const TAP = 900;

let stop = (): void => undefined;

function gestureOf(choices: readonly Choice[]): Gesture | null {
  const known = new Set(choices.map(({ move }) => GESTURES[move.type] ?? null));
  for (const gesture of ['pile', 'table', 'stock', 'cards', 'swap'] as const) if (known.has(gesture)) return gesture;
  return null;
}

function some(selector: string): HTMLElement[] {
  const cards = [...document.querySelectorAll<HTMLElement>(selector)];
  const chosen = new Set(shuffled(cards).slice(0, MOST));
  return cards.filter(card => chosen.has(card));
}

function centre(item: Element): Point {
  const { left, top, width, height } = item.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
}

function found(selector: string): Element {
  const item = document.querySelector(selector);
  if (item === null) throw new Error(`${selector} is not on the table`);
  return item;
}

function moved({ x, y }: Point): string {
  return `translate(${String(x)}px, ${String(y)}px)`;
}

async function played(animations: readonly Animation[]): Promise<void> {
  await Promise.all(animations.map(({ finished }) => finished));
}

async function dragged(scene: HTMLElement, card: HTMLElement, to: Point): Promise<void> {
  const from = centre(card);
  const width = card.getBoundingClientRect().width;
  const held = make('div', 'held', '');
  const copy = card.cloneNode(true);
  if (!(copy instanceof HTMLElement)) throw new Error('a card is not an element');
  copy.className = 'card';
  held.style.width = `${String(width)}px`;
  held.append(copy, make('span', 'finger', ''));
  scene.append(held);
  const [start, end] = [moved(from), moved(to)];
  await played([
    held.animate([{ transform: start, opacity: 0 }, { transform: start, opacity: 1, offset: 0.18, easing: 'ease-in-out' }, { transform: end, opacity: 1, offset: 0.72 }, { transform: end, opacity: 1, offset: 0.86 }, { transform: end, opacity: 0 }], { duration: DRAG, fill: 'both' }),
    card.animate([{ opacity: 1 }, { opacity: 0.25, offset: 0.18 }, { opacity: 0.25, offset: 0.86 }, { opacity: 1 }], { duration: DRAG }),
  ]);
  held.remove();
}

async function tapped(scene: HTMLElement, item: Element): Promise<void> {
  const finger = make('span', 'finger', '');
  scene.append(finger);
  const place = moved(centre(item));
  await played([finger.animate([{ transform: `${place} scale(1.3)`, opacity: 0 }, { transform: `${place} scale(1.3)`, opacity: 1, offset: 0.35 }, { transform: `${place} scale(.8)`, opacity: 1, offset: 0.55 }, { transform: `${place} scale(1.1)`, opacity: 0 }], { duration: TAP, fill: 'both' })]);
  finger.remove();
}

async function perform(gesture: Gesture, scene: HTMLElement): Promise<void> {
  if (gesture === 'table' || gesture === 'pile') {
    const to = centre(found(gesture === 'pile' ? '#pile > :first-child' : '#table'));
    for (const card of some(HAND)) if (scene.isConnected) await dragged(scene, card, to);
    return;
  }
  const items = gesture === 'cards' ? some(HAND) : TAPPED[gesture].map(found);
  for (const item of items) if (scene.isConnected) await tapped(scene, item);
}

export function hideGesture(): void {
  stop();
}

export function showGesture(choices: readonly Choice[]): void {
  stop();
  const gesture = gestureOf(choices);
  if (gesture === null || still() || seatsTaken() > 0 || localStorage.getItem(KEY + gesture) !== null) return;
  const scene = make('div', '', '');
  scene.id = 'gesture';
  scene.setAttribute('aria-hidden', 'true');
  const listening = new AbortController();
  let timer = 0;
  const close = (): void => {
    clearTimeout(timer);
    listening.abort();
    for (const animation of scene.getAnimations({ subtree: true })) animation.cancel();
    scene.remove();
  };
  stop = close;
  addEventListener('pointerdown', close, { signal: listening.signal, capture: true });
  uncovered(() => {
    timer = window.setTimeout(() => {
      localStorage.setItem(KEY + gesture, 'yes');
      document.body.append(scene);
      perform(gesture, scene).catch((error: unknown) => { if (scene.isConnected) reportError(error); }).finally(close);
    }, waiting() + PAUSE);
  }, listening.signal);
}
