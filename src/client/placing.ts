import type { AnyView } from '../views.ts';
import { make } from './dom.ts';
import { type Side, sideOf, spotOf } from './players.ts';

const GAP = 8;
const EDGE = 8;
const WORDS = '#piles p,#turn,.seat .tag';
const THINGS = '#piles .card,#corner button,#aids button';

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
  if (trick === null) return [];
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

function occupied(view: AnyView): DOMRect[] {
  return [
    ...thrownSpots(view),
    ...[...document.querySelectorAll(WORDS)].map(written),
    ...[...document.querySelectorAll(THINGS)].map(thing => thing.getBoundingClientRect()),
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

export function placeFor(view: AnyView, seat: number, tag: DOMRect, { offsetWidth: width, offsetHeight: height }: HTMLElement): DOMRect {
  const liked = favourite(tag, sideOf(view, seat), width, height);
  const taken = occupied(view);
  const across = [tag.x - width - GAP, tag.right - width, tag.x + (tag.width - width) / 2, tag.x, tag.right + GAP];
  const down = [tag.y - height - GAP, tag.y + (tag.height - height) / 2, tag.bottom + GAP];
  const [best] = across.flatMap(x => down.map(y => new DOMRect(between(x, innerWidth - width), between(y, innerHeight - height), width, height)))
    .map(place => ({ place, covered: taken.reduce((total, thing) => total + shared(place, thing), 0), distance: Math.hypot(place.x - liked.x, place.y - liked.y) }))
    .sort((one, other) => one.covered - other.covered || one.distance - other.distance);
  if (best === undefined) throw new Error('a bubble has no place');
  return beside(best.place);
}

function beside(box: DOMRect): DOMRect {
  const panel = document.querySelector('.panel:not([hidden])')?.getBoundingClientRect();
  if (panel === undefined || shared(box, panel) === 0) return box;
  const left = panel.left - box.width - GAP;
  return left >= EDGE ? new DOMRect(left, box.y, box.width, box.height) : new DOMRect(box.x, between(panel.bottom + GAP, innerHeight - box.height), box.width, box.height);
}
