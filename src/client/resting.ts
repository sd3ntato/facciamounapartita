import type { AnyView } from '../views.ts';
import { carry, raise } from './ghost.ts';
import { store } from './store.ts';

interface Rest {
  readonly id: number;
  readonly ghost: HTMLElement;
}

let rest: Rest | null = null;

export function endRest(): void {
  if (rest === null) return;
  rest.ghost.remove();
  if (store.lifted === rest.id) store.lifted = null;
  rest = null;
}

export function restAt(id: number, at: DOMRect): void {
  endRest();
  const ghost = raise(id);
  carry(ghost, at.left, at.top);
  rest = { id, ghost };
}

export function keepRest({ table, you }: AnyView): void {
  const waiting = rest !== null && table?.turn === you && table.hand?.includes(rest.id) === true;
  if (!waiting) endRest();
}
