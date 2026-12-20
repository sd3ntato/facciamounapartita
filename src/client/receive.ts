import type { View } from '../protocol.ts';
import { changed, mine, store } from './store.ts';

function adopt(): void {
  const own = mine() ? store.view?.table?.draft ?? [] : [];
  store.staged = own.map(group => ({ key: group.key, cards: [...group.cards], at: group.at }));
  store.keys = Math.max(store.keys, ...own.map(group => group.key + 1));
}

export function receive(view: View): void {
  store.view = view;
  store.notice = null;
  adopt();
  changed();
}

export function rejected(message: string): void {
  store.notice = message;
  adopt();
  changed();
}
