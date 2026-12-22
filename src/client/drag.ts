import { arrangeAs, moveInHand } from './arranging.ts';
import { begin, holding } from './gesture.ts';
import { carry, highlight, lower, raise } from './ghost.ts';
import { drop, type Target } from './intents.ts';
import { type Spot, spotAt } from './spots.ts';
import { THRESHOLD } from './sliding.ts';
import { changed, store } from './store.ts';

interface Lift {
  readonly id: number;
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
  if (lift.ghost === null && Math.hypot(event.clientX - lift.x, event.clientY - lift.y) >= THRESHOLD) lift.ghost = raise(lift.id);
  if (lift.ghost === null) return;
  carry(lift.ghost, event.clientX - lift.dx, event.clientY - lift.dy);
  const carried = lift.ghost.getBoundingClientRect();
  const over = spotAt(event.clientX, event.clientY, lift.id, carried);
  if (over?.target.kind === 'hand') moveInHand(lift.id, carried.x + carried.width / 2);
  else arrangeAs(lift.arranged);
  highlight(lift.over, over);
  lift.over = over;
}

function release(event: PointerEvent, dropped: boolean): void {
  if (lift === null) return;
  const { id, ghost, over, arranged } = lift;
  lift = null;
  const aimed = dropped && ghost !== null ? spotAt(event.clientX, event.clientY, id, ghost.getBoundingClientRect())?.target : undefined;
  lower(ghost, over);
  const target: Target | undefined = ghost === null && dropped ? { kind: 'hand' } : aimed;
  if (target?.kind !== 'hand') store.arranged = arranged;
  if (target === undefined) changed();
  else drop(id, target);
}

export function draggable(element: HTMLElement, id: number): void {
  element.addEventListener('pointerdown', event => {
    if (!begin(event, release)) return;
    const box = element.getBoundingClientRect();
    lift = { id, x: event.clientX, y: event.clientY, dx: event.clientX - box.left, dy: event.clientY - box.top, arranged: store.arranged, ghost: null, over: null };
  });
}

export function wireDrag(): void {
  addEventListener('pointermove', follow);
}
