import type { AnyView } from '../views.ts';
import { carry, held } from './ghost.ts';

const rests = new Map<number, HTMLElement>();

function end(id: number): void {
  rests.get(id)?.remove();
  rests.delete(id);
}

export function resting(id: number): boolean {
  return rests.has(id);
}

export function endRests(): void {
  for (const id of [...rests.keys()]) end(id);
}

export function restAt(id: number, at: DOMRect): void {
  end(id);
  const ghost = held(id);
  carry(ghost, at.left, at.top);
  rests.set(id, ghost);
}

export function keepRests({ table, you }: AnyView): void {
  for (const id of [...rests.keys()]) if (table?.turn !== you || !table.hand?.includes(id)) end(id);
}
