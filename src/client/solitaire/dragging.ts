import { keepEdge } from '../edge.ts';
import { THRESHOLD } from '../gesture.ts';
import { glide } from './cards.ts';

export interface Dragging {
  readonly lifts: (card: HTMLButtonElement) => readonly HTMLElement[];
  readonly fits: (card: HTMLButtonElement, to: number) => boolean;
  readonly put: (card: HTMLButtonElement, to: number, boxes: readonly DOMRect[]) => void;
  readonly tap: (card: HTMLButtonElement) => void;
}

interface Lift {
  readonly card: HTMLButtonElement;
  readonly cards: readonly HTMLElement[];
  readonly pointer: number;
  readonly x: number;
  readonly y: number;
  moving: boolean;
  edged: boolean;
}

export function spots(table: HTMLElement): HTMLElement[] {
  return [...table.querySelectorAll<HTMLElement>('[data-spot]')];
}

export function spotOf(item: Element): number {
  const spot = item.closest<HTMLElement>('[data-spot]')?.dataset.spot;
  if (spot === undefined) throw new Error('a card lies nowhere');
  return Number(spot);
}

function pressed(target: EventTarget | null): HTMLButtonElement | null {
  const card = target instanceof Element ? target.closest('.card') : null;
  return card instanceof HTMLButtonElement && !card.disabled ? card : null;
}

export function wireDragging(table: HTMLElement, { lifts, fits, put, tap }: Dragging): void {
  let lift: Lift | null = null;
  let dragged = false;

  const targetAt = (event: PointerEvent, card: HTMLButtonElement): number | null => {
    const under = document.elementsFromPoint(event.clientX, event.clientY).map(item => item.closest<HTMLElement>('[data-spot]')).find(item => item !== null);
    if (under === undefined || !card.isConnected) return null;
    const to = spotOf(under);
    return fits(card, to) ? to : null;
  };
  const mark = (to: number | null): void => {
    for (const spot of spots(table)) spot.classList.toggle('over', to !== null && spotOf(spot) === to);
  };
  const drop = (event: PointerEvent, landed: boolean): void => {
    if (lift?.pointer !== event.pointerId) return;
    const { card, cards, moving, edged } = lift;
    lift = null;
    mark(null);
    if (!moving) {
      if (edged && landed) tap(card);
      return;
    }
    const boxes = cards.map(item => item.getBoundingClientRect());
    const to = landed ? targetAt(event, card) : null;
    for (const item of cards) {
      item.style.transform = '';
      item.classList.remove('held');
    }
    if (to !== null) put(card, to, boxes);
    else cards.forEach((item, index) => {
      const box = boxes[index];
      if (box !== undefined && item.isConnected) glide(item, box);
    });
  };

  table.addEventListener('pointerdown', event => {
    dragged = false;
    const card = pressed(event.target);
    if (card === null || lift !== null || event.button !== 0) return;
    lift = { card, cards: lifts(card), pointer: event.pointerId, x: event.clientX, y: event.clientY, moving: false, edged: false };
  });
  keepEdge(table, () => {
    if (lift === null) return false;
    lift.edged = true;
    return true;
  });
  addEventListener('pointermove', event => {
    if (lift?.pointer !== event.pointerId) return;
    const [dx, dy] = [event.clientX - lift.x, event.clientY - lift.y];
    if (!lift.moving && Math.hypot(dx, dy) < THRESHOLD) return;
    lift.moving = true;
    dragged = true;
    for (const item of lift.cards) {
      item.classList.add('held');
      item.style.transform = `translate(${String(dx)}px, ${String(dy)}px)`;
    }
    mark(targetAt(event, lift.card));
  });
  addEventListener('pointerup', event => { drop(event, true); });
  addEventListener('pointercancel', event => { drop(event, false); });
  table.addEventListener('click', ({ target, detail }) => {
    const card = pressed(target);
    if (card !== null && (!dragged || detail === 0)) tap(card);
  });
}
