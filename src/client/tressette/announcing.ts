import type { Called } from '../../tressette/state.ts';
import { showBubble } from '../bubbles.ts';
import { listed } from '../listing.ts';
import { sound } from '../sounds.ts';
import { described } from './calling.ts';

const READ = 6000;

export function announce(calls: readonly Called[]): void {
  const seats = [...new Set(calls.map(({ seat }) => seat))];
  for (const seat of seats) {
    const own = calls.filter(called => called.seat === seat).map(({ call }) => call);
    const points = own.reduce((total, call) => total + call.points, 0);
    showBubble(seat, [`${listed(own.map(described))}: +${String(points)}`], READ);
  }
  if (seats.length > 0) sound(['word'], 0);
}
