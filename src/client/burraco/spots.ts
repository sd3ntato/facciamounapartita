import { landing } from '../area.ts';
import { pulled } from '../pulling.ts';
import type { Spot, Target } from '../target.ts';
import { shownTable } from '../store.ts';
import { carried, ownMelds, ownTable, welcoming } from './laying.ts';

function wanted(element: HTMLElement, ids: readonly number[]): Target | null {
  const table = shownTable();
  const index = Number(element.dataset.index);
  const meld = table === null ? undefined : ownMelds(ownTable(table))[index];
  return meld !== undefined && welcoming(meld, ids) ? { kind: 'meld', index } : null;
}

export function spotAt(x: number, y: number, id: number, box: DOMRect): Spot | null {
  const element = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-drop]') ?? null;
  if (element === null) return null;
  const kind = element.dataset.drop;
  if (kind === 'hand' || kind === 'pile') return { element, target: { kind } };
  if (kind === 'meld') return { element, target: { kind, index: Number(element.dataset.index) } };
  if (kind !== 'table') throw new Error(`unknown drop target ${String(kind)}`);
  return pulled(box, '[data-drop="meld"]', found => wanted(found, carried(id))) ?? { element, target: { kind, at: landing(x, y) } };
}
