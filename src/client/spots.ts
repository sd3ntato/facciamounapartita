import type { Box } from '../geometry.ts';
import { landing } from './area.ts';
import type { Target } from './intents.ts';
import { touching, welcome } from './magnet.ts';
import { mine, store } from './store.ts';

export interface Spot {
  readonly element: HTMLElement;
  readonly target: Target;
}

interface Pull {
  readonly spot: Spot;
  readonly strength: number;
}

function read(element: HTMLElement, carried: DOMRect): Target {
  const kind = element.dataset.drop;
  if (kind === 'table') return { kind, at: landing(carried.x + carried.width / 2, carried.y + carried.height / 2) };
  if (kind === 'hand' || kind === 'pile') return { kind };
  if (kind === 'group' || kind === 'meld' || kind === 'joker') return { kind, index: Number(element.dataset.index) };
  throw new Error(`unknown drop target ${String(kind)}`);
}

function wanted(target: Target, id: number): Target | null {
  if (target.kind === 'group') return store.staged[target.index]?.cards.includes(id) === true ? null : target;
  const view = store.view;
  if (target.kind !== 'meld' || view === null || view.you === null || view.table === null) return null;
  const { table, you } = view;
  const laid = table.melds[target.index];
  if (laid === undefined || !mine() || table.phase !== 'play' || table.players[you]?.opened !== true) return null;
  const kind = welcome(laid, id);
  return kind === null ? null : { kind, index: target.index };
}

function boxOf({ x, y, width: w, height: h }: DOMRect): Box {
  return { x, y, w, h };
}

function pulled(id: number, carried: DOMRect): Spot | null {
  const pulls = [...document.querySelectorAll<HTMLElement>('[data-drop="group"],[data-drop="meld"]')].flatMap((element): Pull[] => {
    const strength = touching(boxOf(carried), boxOf(element.getBoundingClientRect()));
    const target = strength === 0 ? null : wanted(read(element, carried), id);
    return target === null ? [] : [{ spot: { element, target }, strength }];
  });
  return pulls.sort((a, b) => b.strength - a.strength)[0]?.spot ?? null;
}

export function spotAt(x: number, y: number, id: number, carried: DOMRect): Spot | null {
  const element = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-drop]') ?? null;
  if (element === null) return null;
  const direct = { element, target: read(element, carried) };
  const { kind } = direct.target;
  if (kind === 'hand' || kind === 'pile' || kind === 'group' || kind === 'joker') return direct;
  const target = wanted(direct.target, id);
  return target === null ? pulled(id, carried) ?? direct : { element, target };
}

export function marked(element: HTMLElement, kind: string, index: number): HTMLElement {
  element.dataset.drop = kind;
  element.dataset.index = String(index);
  return element;
}
