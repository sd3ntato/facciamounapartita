import { landing } from '../area.ts';
import { pulled } from '../pulling.ts';
import { mine } from '../store.ts';
import type { Spot, Target } from '../target.ts';
import { arranging, currentLaid, laying } from './laying.ts';

function read(element: HTMLElement, carried: DOMRect): Target {
  const kind = element.dataset.drop;
  if (kind === 'table') return { kind, at: landing(carried.x + carried.width / 2, carried.y + carried.height / 2) };
  if (kind === 'hand' || kind === 'pile') return { kind };
  if (kind === 'group' || kind === 'meld' || kind === 'joker') return { kind, index: Number(element.dataset.index) };
  throw new Error(`unknown drop target ${String(kind)}`);
}

export type Welcome = (index: number, id: number) => Target | null;

function wanted(target: Target, id: number, welcome: Welcome): Target | null {
  if (target.kind === 'group') return laying.staged[target.index]?.cards.includes(id) === true ? null : target;
  return target.kind === 'meld' ? welcome(target.index, id) : null;
}

export function spotting(welcome: Welcome): (x: number, y: number, id: number, carried: DOMRect) => Spot | null {
  return (x, y, id, carried) => {
    const element = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-drop]') ?? null;
    if (element === null) return null;
    const direct = { element, target: read(element, carried) };
    const { kind } = direct.target;
    if (kind === 'hand') return direct;
    const table = currentLaid();
    if (table === null || !mine() || !arranging(table) || (table.phase === 'draw' && kind !== 'table' && kind !== 'group')) return null;
    if (kind === 'pile' || kind === 'group' || kind === 'joker') return direct;
    const target = wanted(direct.target, id, welcome);
    return target === null ? pulled(carried, '[data-drop="group"],[data-drop="meld"]', found => wanted(read(found, carried), id, welcome)) ?? direct : { element, target };
  };
}

export function marked(element: HTMLElement, kind: string, index: number): HTMLElement {
  element.dataset.drop = kind;
  element.dataset.index = String(index);
  return element;
}
