import type { AnyView } from '../views.ts';
import { withBots } from './alone.ts';
import { send } from './channel.ts';
import { element, show } from './dom.ts';
import { store } from './store.ts';

let asked = false;

function undoable(view: AnyView | null): boolean {
  return withBots(view) && view.past !== null && view.past > 0;
}

export function wentBack(before: AnyView | null, view: AnyView): before is AnyView {
  if (!asked || !withBots(before) || before.past === null || view.table === null || view.past === null) return false;
  if (view.past >= before.past) return false;
  asked = false;
  return true;
}

export function forgetUndo(): void {
  asked = false;
}

export function renderUndo(): void {
  show('revert', withBots(store.view));
  element('revert', HTMLButtonElement).disabled = !undoable(store.view);
}

function undo(): void {
  if (undoable(store.view)) asked = send({ type: 'rewind' });
}

function typing(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
}

export function wireUndo(): void {
  element('revert', HTMLButtonElement).addEventListener('click', undo);
  addEventListener('keydown', event => {
    if (event.key.toLowerCase() !== 'z' || !(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey || typing(event.target)) return;
    event.preventDefault();
    undo();
  });
}
