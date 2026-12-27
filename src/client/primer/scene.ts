import { idOf } from '../../game/french.ts';
import { element, make } from '../dom.ts';
import { back, face } from '../face.ts';
import { measured } from '../landing.ts';
import type { Lesson, Shown } from './lesson.ts';
import { during, LENGTH, type Place, travel } from './timeline.ts';

const SECOND = 1000;
const PRESS = { from: 600, to: 800 };
const DRAW = { from: 750, to: 1250 };
const LAY = { from: 2050, step: 260, length: 450 };
const DISCARD = { from: 4500, to: 5050 };
const CAPTIONS = [{ from: 100, to: 1550 }, { from: 1550, to: 4050 }, { from: 4050, to: LENGTH }] as const;
const TOUCHES = [{ from: 250, to: 1200 }, { from: 1650, to: 2750 }, { from: 4150, to: 5350 }] as const;
const LAP = 0.7;
const LAID = 0.8;

export interface Cast {
  readonly melded: readonly HTMLElement[];
  readonly drawn: HTMLElement;
  readonly kept: HTMLElement;
  readonly discard: HTMLElement;
  readonly captions: readonly string[];
}

function played(card: Shown): HTMLElement {
  return face(idOf(card));
}

export function castOf({ held, drawn, kept, discard, captions }: Lesson): Cast {
  const last = played(drawn);
  return { melded: [...held.map(played), last], drawn: last, kept: played(kept), discard: played(discard), captions };
}

function hand({ melded, drawn, kept, discard }: Cast): HTMLElement[] {
  return [...melded.filter(card => card !== drawn), kept, discard, drawn];
}

export function loaded(cast: Cast): boolean {
  return hand(cast).every(card => card.querySelector('img')?.complete === true);
}

function centre({ left, top, width, height }: DOMRect, full: number): Place {
  return { x: left + width / 2, y: top + height / 2, scale: width / full };
}

function row(count: number, middle: Place, full: number): Place[] {
  return Array.from({ length: count }, (_, at) => ({ ...middle, x: middle.x + (at - (count - 1) / 2) * full * middle.scale * LAP }));
}

function placeOf(places: readonly Place[], at: number): Place {
  const place = places[at];
  if (place === undefined) throw new Error(`there is no place ${String(at)} in the primer`);
  return place;
}

function pileCopy(): HTMLElement {
  const top = element('pile', HTMLButtonElement).firstElementChild?.cloneNode(true);
  if (!(top instanceof HTMLElement)) throw new Error('the pile shows nothing');
  return top;
}

function stand(item: HTMLElement, { left, top }: DOMRect): HTMLElement {
  item.classList.add('standing');
  item.style.left = `${String(left)}px`;
  item.style.top = `${String(top)}px`;
  return item;
}

function direct(cast: Cast, finger: HTMLElement): void {
  const cards = hand(cast);
  const own = measured('#hand .card');
  const stockBox = measured('#stock .back');
  const stock = centre(stockBox, own.width);
  const pile = centre(measured('#pile > :first-child'), own.width);
  const held = row(cards.length, { x: innerWidth / 2, y: own.top + own.height / 2, scale: 1 }, own.width);
  const laid = row(cast.melded.length, { x: innerWidth / 2, y: (stockBox.bottom + own.top) / 2, scale: LAID }, own.width);
  const heldAt = (card: HTMLElement): Place => placeOf(held, cards.indexOf(card));
  const drawing = { ...DRAW, place: heldAt(cast.drawn) };
  cast.melded.forEach((card, at) => {
    const from = LAY.from + at * LAY.step;
    const laying = { from, to: from + LAY.length, place: placeOf(laid, at) };
    if (card === cast.drawn) travel(card, stock, [drawing, laying]);
    else travel(card, heldAt(card), [laying]);
  });
  during(cast.drawn, [{ from: PRESS.to, to: LENGTH }]);
  travel(cast.kept, heldAt(cast.kept), []);
  travel(cast.discard, heldAt(cast.discard), [{ ...DISCARD, place: pile }]);
  const still = (place: Place): Place => ({ ...place, scale: 1 });
  const pressed = { ...still(stock), scale: 0.75 };
  travel(finger, still(stock), [
    { from: PRESS.from, to: (PRESS.from + PRESS.to) / 2, place: pressed },
    { from: (PRESS.from + PRESS.to) / 2, to: PRESS.to, place: still(stock) },
    { from: 1300, to: 1600, place: still(placeOf(held, 0)) },
    { from: LAY.from, to: LAY.from + LAY.length, place: still(placeOf(laid, 0)) },
    { from: 3000, to: 4000, place: still(heldAt(cast.discard)) },
    { ...DISCARD, place: still(pile) },
  ]);
  during(finger, TOUCHES);
}

export function perform(cast: Cast, skipped: (seconds: number) => void): void {
  const scene = make('div', '', '');
  scene.id = 'primer';
  scene.setAttribute('aria-hidden', 'true');
  const finger = make('span', 'finger', '');
  const captions = cast.captions.map(text => make('p', '', text));
  scene.append(stand(back(), measured('#stock .back')), stand(pileCopy(), measured('#pile > :first-child')), ...hand(cast), finger, ...captions);
  document.body.append(scene);
  direct(cast, finger);
  captions.forEach((caption, at) => { during(caption, CAPTIONS.slice(at, at + 1)); });
  const shown = during(scene, [{ from: 0, to: LENGTH }]);
  const width = innerWidth;
  const began = performance.now();
  const listening = new AbortController();
  const close = (): void => {
    listening.abort();
    scene.remove();
  };
  const skip = (): void => {
    skipped(Math.round((performance.now() - began) / SECOND));
    close();
  };
  shown.addEventListener('finish', close, { signal: listening.signal });
  scene.addEventListener('click', skip, { signal: listening.signal });
  addEventListener('keydown', skip, { signal: listening.signal });
  addEventListener('resize', () => { if (innerWidth !== width) close(); }, { signal: listening.signal });
}
