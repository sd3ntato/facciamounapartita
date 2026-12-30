import { entry } from '../../game/errors.ts';
import { FLIGHT, launch } from '../motion.ts';
import { hold, waiting } from '../pacing.ts';
import { sound } from '../sounds.ts';
import { purse } from './pouring.ts';

export interface Landing {
  readonly selector: string;
  readonly from: DOMRect;
}

export function spotOf(seat: number): string {
  return `.spot[data-key="${String(seat)}"]`;
}

export function flying(landings: readonly Landing[], cue: 'discard' | 'chip'): () => void {
  return () => {
    if (landings.length === 0) return;
    const wait = waiting();
    for (const { selector, from } of landings) launch(selector, from, wait);
    sound([cue], wait + FLIGHT);
    hold(wait + FLIGHT);
  };
}

export function staked(old: readonly { readonly bet: number }[], now: readonly { readonly bet: number }[]): Landing[] {
  return now.flatMap(({ bet }, seat) => (bet > entry(old, seat, 'player').bet ? [{ selector: `${spotOf(seat)} .chips`, from: purse(seat) }] : []));
}
