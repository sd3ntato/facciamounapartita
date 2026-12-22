import { pointerBox } from './cursors.ts';
import { fanOf, measured } from './landing.ts';

export function handOf(seat: number): DOMRect {
  return pointerBox(seat) ?? measured(fanOf(seat));
}
