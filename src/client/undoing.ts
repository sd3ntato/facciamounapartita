import type { AnyView } from '../views.ts';
import { withBots } from './alone.ts';
import { send } from './channel.ts';
import { element, show } from './dom.ts';
import { store } from './store.ts';

let asked: AnyView | null = null;

function undoable(view: AnyView | null): boolean {
  return withBots(view) && view.table.outcome === null && view.past !== null && view.past > 0;
}

export function forgetUndo(): void {
  asked = null;
}

export function renderUndo(): void {
  show('revert', withBots(store.view));
  element('revert', HTMLButtonElement).disabled = !undoable(store.view);
}

function undo(): void {
  if (undoable(store.view) && asked !== store.view && send({ type: 'rewind' })) asked = store.view;
}

function typing(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
}

export function wireUndo(): void {
  element('revert', HTMLButtonElement).addEventListener('click', undo);
  addEventListener('keydown', event => {
    if (event.key.toLowerCase() !== 'z' || !(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey || typing(event.target)) return;
    event.preventDefault();
    if (!event.repeat) undo();
  });
}
