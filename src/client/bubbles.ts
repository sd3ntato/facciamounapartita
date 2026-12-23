import { element, make } from './dom.ts';
import { sideOf } from './players.ts';
import { store } from './store.ts';

const GAP = 8;
const EDGE = 8;

const timers = new Map<number, ReturnType<typeof setTimeout>>();

function between(value: number, longest: number): number {
  return Math.max(EDGE, Math.min(value, longest - EDGE));
}

interface Corner {
  readonly left: number;
  readonly top: number;
}

function beside(box: DOMRect): Corner {
  const panel = document.querySelector('.panel:not([hidden])')?.getBoundingClientRect();
  if (panel === undefined || box.right <= panel.left || box.left >= panel.right || box.bottom <= panel.top || box.top >= panel.bottom) return box;
  const left = panel.left - box.width - GAP;
  return left >= EDGE ? { left, top: box.top } : { left: box.left, top: between(panel.bottom + GAP, innerHeight - box.height) };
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
  const x = between(spot.x, innerWidth - width);
  const y = between(spot.y, innerHeight - height);
  const { left, top } = beside(new DOMRect(x, y, width, height));
  bubble.style.left = `${String(left)}px`;
  bubble.style.top = `${String(top)}px`;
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

export function moveBubbles(): void {
  for (const bubble of element('bubbles', HTMLElement).querySelectorAll<HTMLElement>('.bubble')) put(bubble, Number(bubble.dataset.from));
}
