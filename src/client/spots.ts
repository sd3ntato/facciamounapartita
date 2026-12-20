import type { Target } from './intents.ts';
import { landing } from './layout.ts';

export interface Spot {
  readonly element: HTMLElement;
  readonly target: Target;
}

function read(element: HTMLElement, x: number, y: number): Target {
  const kind = element.dataset.drop;
  if (kind === 'table') return { kind, at: landing(x, y) };
  if (kind === 'hand' || kind === 'pile') return { kind };
  if (kind === 'group' || kind === 'meld') return { kind, index: Number(element.dataset.index) };
  throw new Error(`unknown drop target ${String(kind)}`);
}

export function spotAt(x: number, y: number, dx: number, dy: number): Spot | null {
  const element = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-drop]') ?? null;
  return element === null ? null : { element, target: read(element, x - dx, y - dy) };
}

export function marked(element: HTMLElement, kind: string, index: number): HTMLElement {
  element.dataset.drop = kind;
  element.dataset.index = String(index);
  return element;
}
