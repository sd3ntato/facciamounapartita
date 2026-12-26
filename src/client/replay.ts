import type { AnyView } from '../views.ts';
import { element, show } from './dom.ts';
import { listed } from './listing.ts';
import { asked, awaited, rematch } from './rematch.ts';
import { sound } from './sounds.ts';
import { callBack } from './title.ts';

let called = false;

function call(calling: boolean): void {
  if (calling && !called) {
    sound(['turn'], 0);
    callBack('rivincita?');
  }
  called = calling;
}

export function renderCup({ cup }: AnyView, decided: boolean): void {
  show('next', cup === null || !decided);
  show('to-cup', cup !== null && decided);
  if (cup === null) return;
  element('to-cup', HTMLAnchorElement).href = `/torneo/${cup.id}`;
  if (!decided) element('rematch', HTMLParagraphElement).textContent ||= 'pari: rigiocate, passa chi vince';
}

export function renderReplay(view: AnyView, ready: readonly number[]): void {
  const waiting = awaited(view, ready);
  const calling = asked(view, ready);
  const next = element('next', HTMLButtonElement);
  next.textContent = waiting.length === 0 ? 'rivincita' : `aspetto ${listed(waiting)}`;
  next.disabled = waiting.length > 0;
  next.classList.toggle('asked', calling);
  element('rematch', HTMLParagraphElement).textContent = rematch(view, ready);
  element('rematch', HTMLParagraphElement).classList.toggle('asked', calling);
  call(calling);
}

export function renderNext(label: string): void {
  const next = element('next', HTMLButtonElement);
  next.textContent = label;
  next.disabled = false;
  next.classList.remove('asked');
  element('rematch', HTMLParagraphElement).textContent = '';
  called = false;
}
