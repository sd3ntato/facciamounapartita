import type { AnyView } from '../views.ts';
import { element, make } from './dom.ts';
import { covers, placeFor } from './placing.ts';
import { store } from './store.ts';

type Kind = 'words' | 'question';

const timers = new Map<string, ReturnType<typeof setTimeout>>();

function put(bubble: HTMLElement, seat: number): void {
  const { view } = store;
  const tag = document.querySelector(`.seat[data-seat="${String(seat)}"] .tag`)?.getBoundingClientRect();
  if (view === null || tag === undefined) return;
  const { left, top } = placeFor(view, seat, tag, bubble);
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

export function hideWords(): void {
  for (const { dataset } of element('bubbles', HTMLElement).querySelectorAll<HTMLElement>('[data-kind="words"]')) hide(Number(dataset.from), 'words');
}

export function hideQuestion(seat: number): void {
  hide(seat, 'question');
}

function shownBubbles(): HTMLElement[] {
  return [...element('bubbles', HTMLElement).querySelectorAll<HTMLElement>('.bubble:not([hidden])')];
}

export function moveBubbles(): void {
  for (const bubble of shownBubbles()) put(bubble, Number(bubble.dataset.from));
}

export function clearTheWay(view: AnyView): void {
  for (const bubble of shownBubbles()) if (covers(view, bubble)) put(bubble, Number(bubble.dataset.from));
}
