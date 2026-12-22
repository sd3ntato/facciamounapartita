import { landing } from '../area.ts';
import { welcome } from './magnet.ts';
import { pulled } from '../pulling.ts';
import { mine, store } from '../store.ts';
import type { Spot, Target } from '../target.ts';
import { current, laying } from './laying.ts';

function read(element: HTMLElement, carried: DOMRect): Target {
  const kind = element.dataset.drop;
  if (kind === 'table') return { kind, at: landing(carried.x + carried.width / 2, carried.y + carried.height / 2) };
  if (kind === 'hand' || kind === 'pile') return { kind };
  if (kind === 'group' || kind === 'meld' || kind === 'joker') return { kind, index: Number(element.dataset.index) };
  throw new Error(`unknown drop target ${String(kind)}`);
}

function wanted(target: Target, id: number): Target | null {
  if (target.kind === 'group') return laying.staged[target.index]?.cards.includes(id) === true ? null : target;
  const table = current();
  const you = store.view?.you ?? null;
  if (target.kind !== 'meld' || table === null || you === null) return null;
  const laid = table.melds[target.index];
  if (laid === undefined || !mine() || table.phase !== 'play' || table.players[you]?.opened !== true) return null;
  const kind = welcome(laid, id);
  return kind === null ? null : { kind, index: target.index };
}

export function spotAt(x: number, y: number, id: number, carried: DOMRect): Spot | null {
  const element = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-drop]') ?? null;
  if (element === null) return null;
  const direct = { element, target: read(element, carried) };
  const { kind } = direct.target;
  if (kind === 'hand' || kind === 'pile' || kind === 'group' || kind === 'joker') return direct;
  const target = wanted(direct.target, id);
  return target === null ? pulled(carried, '[data-drop="group"],[data-drop="meld"]', found => wanted(read(found, carried), id)) ?? direct : { element, target };
}

export function marked(element: HTMLElement, kind: string, index: number): HTMLElement {
  element.dataset.drop = kind;
  element.dataset.index = String(index);
  return element;
}
