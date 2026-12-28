import type { Command } from '../protocol.ts';
import type { AnyView } from '../views.ts';
import { send } from './channel.ts';
import { store } from './store.ts';

let answered: AnyView | null = null;

export function answer(command: Command): void {
  if (answered !== store.view && send(command)) answered = store.view;
}

export function forgetAnswer(): void {
  answered = null;
}
