import { hover, lower, raise } from './ghost.ts';
import { drop, type Target } from './intents.ts';
import { type Spot, spotAt } from './spots.ts';
import { THRESHOLD } from './sliding.ts';
import { changed } from './store.ts';

interface Lift {
  readonly pointer: number;
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly dx: number;
  readonly dy: number;
  readonly cx: number;
  readonly cy: number;
  ghost: HTMLElement | null;
  over: Spot | null;
}

let lift: Lift | null = null;

function follow(event: PointerEvent): void {
  if (lift?.pointer !== event.pointerId) return;
  if (lift.ghost === null && Math.hypot(event.clientX - lift.x, event.clientY - lift.y) >= THRESHOLD) lift.ghost = raise(lift.id);
  if (lift.ghost === null) return;
  const over = spotAt(event.clientX, event.clientY, lift.cx, lift.cy);
  hover(lift.ghost, event.clientX - lift.dx, event.clientY - lift.dy, lift.over, over);
  lift.over = over;
}

function release(event: PointerEvent, dropped: boolean): void {
  if (lift?.pointer !== event.pointerId) return;
  const { id, ghost, over, cx, cy } = lift;
  lift = null;
  lower(ghost, over);
  const aimed = dropped ? spotAt(event.clientX, event.clientY, cx, cy)?.target : undefined;
  const target: Target | undefined = ghost === null && dropped ? { kind: 'hand' } : aimed;
  if (target === undefined) changed();
  else drop(id, target);
}

export function draggable(element: HTMLElement, id: number): void {
  element.addEventListener('pointerdown', event => {
    if (event.button !== 0 || (lift !== null && lift.pointer !== event.pointerId)) return;
    event.preventDefault();
    release(event, false);
    const box = element.getBoundingClientRect();
    lift = { pointer: event.pointerId, id, x: event.clientX, y: event.clientY, dx: event.clientX - box.left, dy: event.clientY - box.top, cx: box.left + box.width / 2 - event.clientX, cy: box.top + box.height / 2 - event.clientY, ghost: null, over: null };
  });
}

export function wireDrag(): void {
  addEventListener('pointermove', follow);
  addEventListener('pointerup', event => { release(event, true); });
  addEventListener('pointercancel', event => { release(event, false); });
}
