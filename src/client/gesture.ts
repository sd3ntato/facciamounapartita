export const THRESHOLD = 6;

type End = (event: PointerEvent, dropped: boolean) => void;

interface Gesture {
  readonly pointer: number;
  readonly end: End;
}

let current: Gesture | null = null;

function stop(event: PointerEvent, dropped: boolean): void {
  if (current?.pointer !== event.pointerId) return;
  const { end } = current;
  current = null;
  end(event, dropped);
}

export function begin(event: PointerEvent, end: End): boolean {
  if (event.button !== 0 || (current !== null && current.pointer !== event.pointerId)) return false;
  event.preventDefault();
  stop(event, false);
  current = { pointer: event.pointerId, end };
  return true;
}

export function holding(event: PointerEvent): boolean {
  return current?.pointer === event.pointerId;
}

export function wireGestures(): void {
  addEventListener('pointerup', event => { stop(event, true); });
  addEventListener('pointercancel', event => { stop(event, false); });
}
