import { element, make } from './dom.ts';
import { sideOf } from './players.ts';
import { store } from './store.ts';

const GAP = 8;
const EDGE = 8;

const timers = new Map<number, ReturnType<typeof setTimeout>>();

function between(value: number, longest: number): number {
  return Math.max(EDGE, Math.min(value, longest - EDGE));
}

function put(bubble: HTMLElement, seat: number): void {
  const { view } = store;
  const tag = document.querySelector(`.seat[data-seat="${String(seat)}"] .tag`)?.getBoundingClientRect();
  if (view === null || tag === undefined) return;
  const { offsetWidth: width, offsetHeight: height } = bubble;
  const side = sideOf(view, seat);
  const middle = { x: tag.x + (tag.width - width) / 2, y: tag.y + (tag.height - height) / 2 };
  const spot = {
    below: { x: tag.x, y: tag.y - height - GAP },
    across: { x: middle.x, y: tag.bottom + GAP },
    left: { x: tag.right + GAP, y: middle.y },
    right: { x: tag.x - width - GAP, y: middle.y },
  }[side];
  bubble.style.left = `${String(between(spot.x, innerWidth - width))}px`;
  bubble.style.top = `${String(between(spot.y, innerHeight - height))}px`;
}

export function hideBubble(seat: number): void {
  clearTimeout(timers.get(seat));
  element('bubbles', HTMLElement).querySelector(`[data-from="${String(seat)}"]`)?.remove();
}

export function showBubble(seat: number, content: readonly (string | HTMLElement)[], length: number): void {
  hideBubble(seat);
  const bubble = make('div', 'bubble', '');
  bubble.dataset.from = String(seat);
  bubble.append(...content);
  element('bubbles', HTMLElement).append(bubble);
  put(bubble, seat);
  timers.set(seat, setTimeout(() => { hideBubble(seat); }, length));
}
