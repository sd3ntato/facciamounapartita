import type { AnyView } from '../views.ts';
import { make } from './dom.ts';
import { type Side, sideOf, spotOf } from './players.ts';

const GAP = 8;
const EDGE = 8;
const STEP = 24;
const WORDS = '#piles p,#question,#turn,.seat .tag';
const THINGS = '#piles .card,#hand .card,.offer,button,.bubble:not([hidden]),.panel:not([hidden])';

function between(value: number, longest: number): number {
  return Math.max(EDGE, Math.min(value, longest - EDGE));
}

function written(line: Element): DOMRect {
  const range = document.createRange();
  range.selectNodeContents(line);
  return range.getBoundingClientRect();
}

function thrownSpots(view: AnyView): DOMRect[] {
  const trick = document.querySelector('#trick');
  if (trick === null || document.querySelector('.offer') !== null) return [];
  const probes = view.seats.map((_, seat) => {
    const probe = make('div', ['card', ...spotOf(view, seat)].join(' '), '');
    probe.style.height = 'calc(var(--thrown)*var(--tall))';
    return probe;
  });
  trick.append(...probes);
  const spots = probes.map(probe => probe.getBoundingClientRect());
  for (const probe of probes) probe.remove();
  return spots;
}

function occupied(view: AnyView, bubble: HTMLElement): DOMRect[] {
  return [
    ...thrownSpots(view),
    ...[...document.querySelectorAll(WORDS)].map(written),
    ...[...document.querySelectorAll(THINGS)].filter(thing => thing !== bubble && !bubble.contains(thing)).map(thing => thing.getBoundingClientRect()),
  ];
}

function shared(one: DOMRect, other: DOMRect): number {
  const width = Math.min(one.right, other.right) - Math.max(one.left, other.left);
  const height = Math.min(one.bottom, other.bottom) - Math.max(one.top, other.top);
  return Math.max(0, width) * Math.max(0, height);
}

function favourite(tag: DOMRect, side: Side, width: number, height: number): DOMPoint {
  const middle = tag.y + (tag.height - height) / 2;
  switch (side) {
    case 'below': return new DOMPoint(tag.x, tag.y - height - GAP);
    case 'across': return new DOMPoint(tag.x + (tag.width - width) / 2, tag.bottom + GAP);
    case 'left': return new DOMPoint(tag.right + GAP, middle);
    case 'right': return new DOMPoint(tag.x - width - GAP, middle);
  }
}

function covered(place: DOMRect, taken: readonly DOMRect[]): number {
  return taken.reduce((total, thing) => total + shared(place, thing), 0);
}

export function covers(view: AnyView, bubble: HTMLElement): boolean {
  return covered(bubble.getBoundingClientRect(), occupied(view, bubble)) > 0;
}

function steps(longest: number): number[] {
  return Array.from({ length: Math.ceil(longest / STEP) }, (_, step) => step * STEP);
}

export function placeFor(view: AnyView, seat: number, tag: DOMRect, bubble: HTMLElement): DOMRect {
  const { offsetWidth: width, offsetHeight: height } = bubble;
  const liked = favourite(tag, sideOf(view, seat), width, height);
  const taken = occupied(view, bubble);
  const across = [tag.x - width - GAP, tag.right - width, tag.x + (tag.width - width) / 2, tag.x, tag.right + GAP, ...steps(innerWidth)];
  const down = [tag.y - height - GAP, tag.y + (tag.height - height) / 2, tag.bottom + GAP, ...steps(innerHeight)];
  const [best] = across.flatMap(x => down.map(y => new DOMRect(between(x, innerWidth - width), between(y, innerHeight - height), width, height)))
    .map(place => ({ place, covered: covered(place, taken), distance: Math.hypot(place.x - liked.x, place.y - liked.y) }))
    .sort((one, other) => one.covered - other.covered || one.distance - other.distance);
  if (best === undefined) throw new Error('a bubble has no place');
  return best.place;
}
