export const LENGTH = 5900;
const FADE = 200;

export interface Span {
  readonly from: number;
  readonly to: number;
}

export interface Place {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
}

export interface Move extends Span {
  readonly place: Place;
}

function transform({ x, y, scale }: Place): string {
  return `translate(${String(x)}px, ${String(y)}px) translate(-50%, -50%) scale(${String(scale)})`;
}

export function travel(item: HTMLElement, start: Place, moves: readonly Move[]): void {
  const stops = moves.flatMap(({ from, to, place }, at) => [{ at: from, place: moves[at - 1]?.place ?? start }, { at: to, place }]);
  const frames = [{ at: 0, place: start }, ...stops, { at: LENGTH, place: moves.at(-1)?.place ?? start }];
  item.animate(frames.map(({ at, place }) => ({ offset: at / LENGTH, transform: transform(place), easing: 'ease-in-out' })), { duration: LENGTH, fill: 'both' });
}

export function during(item: HTMLElement, spans: readonly Span[]): Animation {
  const frames = spans.flatMap(({ from, to }) => [{ at: from, opacity: 0 }, { at: from + FADE, opacity: 1 }, { at: to - FADE, opacity: 1 }, { at: to, opacity: 0 }]);
  return item.animate([{ offset: 0, opacity: 0 }, ...frames.map(({ at, opacity }) => ({ offset: at / LENGTH, opacity })), { offset: 1, opacity: 0 }], { duration: LENGTH, fill: 'both' });
}
