import { arrangeAs, moveInHand } from './arranging.ts';
import { keepEdge } from './edge.ts';
import { begin, holding, THRESHOLD } from './gesture.ts';
import { carry, highlight, lower, raise } from './ghost.ts';
import { page } from './page.ts';
import { denied } from './receive.ts';
import { endRest, restAt } from './resting.ts';
import { changed, store } from './store.ts';
import { returned } from './studying.ts';
import type { Spot } from './target.ts';

interface Lift {
  readonly id: number;
  readonly box: DOMRect;
  readonly x: number;
  readonly y: number;
  readonly dx: number;
  readonly dy: number;
  readonly arranged: number[] | null;
  ghost: HTMLElement | null;
  over: Spot | null;
}

let lift: Lift | null = null;

function follow(event: PointerEvent): void {
  if (lift === null || !holding(event)) return;
  if (lift.ghost === null && Math.hypot(event.clientX - lift.x, event.clientY - lift.y) >= THRESHOLD) {
    endRest(lift.id);
    lift.ghost = raise(lift.id);
  }
  if (lift.ghost === null) return;
  carry(lift.ghost, event.clientX - lift.dx, event.clientY - lift.dy);
  const carried = lift.ghost.getBoundingClientRect();
  const over = page().spotAt(event.clientX, event.clientY, lift.id, carried);
  if (over?.target.kind === 'hand') moveInHand(lift.id, carried.x + carried.width / 2, carried.y + carried.height / 2);
  else arrangeAs(lift.arranged);
  highlight(lift.over, over);
  lift.over = over;
}

function release(event: PointerEvent, dropped: boolean): void {
  if (lift === null) return;
  const { id, box, ghost, over, arranged } = lift;
  lift = null;
  if (ghost === null) {
    if (dropped) page().tap(id, box);
    return;
  }
  const from = ghost.getBoundingClientRect();
  const target = dropped ? page().spotAt(event.clientX, event.clientY, id, from)?.target : undefined;
  lower(ghost, over);
  if (target?.kind !== 'hand') store.arranged = arranged;
  if (target === undefined) {
    if (dropped) {
      returned();
      denied();
    }
    else changed();
  }
  else if (page().drop(id, target, from)) {
    restAt(id, from);
    changed();
  }
}

export function draggable(element: HTMLElement, id: number): void {
  keepEdge(element, () => true);
  element.addEventListener('pointerdown', event => {
    if (!begin(event, release)) return;
    const box = element.getBoundingClientRect();
    lift = { id, box, x: event.clientX, y: event.clientY, dx: event.clientX - box.left, dy: event.clientY - box.top, arranged: store.arranged, ghost: null, over: null };
  });
}

export function wireDrag(): void {
  addEventListener('pointermove', follow);
}
