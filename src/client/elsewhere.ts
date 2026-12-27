import { heads } from '../game/random.ts';
import type { AnyView } from '../views.ts';
import type { Elsewhere } from '../visiting.ts';
import { show } from './dom.ts';
import { send } from './visits.ts';

let drawn: Elsewhere | null = null;

export function forgetElsewhere(): void {
  drawn = null;
}

function draw(): Elsewhere {
  const lot: Elsewhere = heads() ? 'shown' : 'hidden';
  send('elsewhere', lot, 0);
  return lot;
}

export function renderElsewhere({ you, cup }: AnyView, over: boolean): void {
  if (over && you !== null && cup === null) drawn ??= draw();
  show('elsewhere', over && drawn === 'shown');
}
