import { element, make } from './dom.ts';
import { sideOf } from './players.ts';
import { store } from './store.ts';

const GAP = 8;
const EDGE = 8;
const NARROW = '(max-width:640px)';
const TIGHT = '(max-width:820px),(max-height:500px)';

type Kind = 'words' | 'question';

const timers = new Map<string, ReturnType<typeof setTimeout>>();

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
  const above = tag.y - height - GAP;
  const under = tag.bottom + GAP;
  const tight = matchMedia(TIGHT).matches;
  const level = matchMedia(NARROW).matches ? under : tight ? above : tag.y + (tag.height - height) / 2;
  const spot = {
    below: { x: tag.x, y: above },
    across: { x: tag.x + (tag.width - width) / 2, y: under },
    left: { x: tight ? tag.x : tag.right + GAP, y: level },
    right: { x: tight ? tag.right - width : tag.x - width - GAP, y: level },
  }[side];
  const x = between(spot.x, innerWidth - width);
  const y = between(spot.y, innerHeight - height);
  const { left, top } = beside(new DOMRect(x, y, width, height));
  bubble.style.left = `${String(left)}px`;
  bubble.style.top = `${String(top)}px`;
}

function bubbleOf(seat: number, kind: Kind): HTMLElement | null {
  return element('bubbles', HTMLElement).querySelector<HTMLElement>(`[data-from="${String(seat)}"][data-kind="${kind}"]`);
}

function showQuestion(seat: number): void {
  const question = bubbleOf(seat, 'question');
  if (question === null) return;
  question.hidden = bubbleOf(seat, 'words') !== null;
  put(question, seat);
}

function hide(seat: number, kind: Kind): void {
  clearTimeout(timers.get(`${kind} ${String(seat)}`));
  bubbleOf(seat, kind)?.remove();
  showQuestion(seat);
}

function open(seat: number, kind: Kind, content: readonly (string | HTMLElement)[], length: number): void {
  hide(seat, kind);
  const bubble = make('div', 'bubble', '');
  bubble.dataset.from = String(seat);
  bubble.dataset.kind = kind;
  bubble.append(...content);
  element('bubbles', HTMLElement).append(bubble);
  put(bubble, seat);
  showQuestion(seat);
  timers.set(`${kind} ${String(seat)}`, setTimeout(() => { hide(seat, kind); }, length));
}

export function showBubble(seat: number, text: string, length: number): void {
  open(seat, 'words', [text], length);
}

export function askInBubble(seat: number, content: readonly (string | HTMLElement)[], length: number): void {
  open(seat, 'question', content, length);
}

export function hideQuestion(seat: number): void {
  hide(seat, 'question');
}

export function moveBubbles(): void {
  for (const bubble of element('bubbles', HTMLElement).querySelectorAll<HTMLElement>('.bubble')) put(bubble, Number(bubble.dataset.from));
}
