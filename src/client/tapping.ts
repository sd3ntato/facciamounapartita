import type { Count, Zone } from '../studying.ts';

const TOGETHER = 5000;

export interface Tap {
  readonly at: number;
  readonly zone: Zone;
  readonly card: string | null;
}

export function meant(before: Tap | null, tap: Tap, playing: boolean, dragged: boolean): Count[] {
  const follows = before !== null && before.card !== null && tap.at - before.at < TOGETHER;
  if (tap.card === null) return follows && playing && (tap.zone === 'table' || tap.zone === 'pile') ? ['aimed'] : [];
  const picked: Count[] = dragged ? ['picked'] : ['picked', 'early'];
  return follows && before.card !== tap.card ? [...picked, 'several'] : picked;
}
