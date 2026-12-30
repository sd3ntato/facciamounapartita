import { entry } from '../../game/errors.ts';
import type { Cue } from '../cue.ts';
import { FLIGHT, type Launch, launchAll } from '../motion.ts';
import { hold, waiting } from '../pacing.ts';
import { sound } from '../sounds.ts';
import { purse } from './pouring.ts';

export type Landing = Omit<Launch, 'delay'>;

export function spotOf(seat: number): string {
  return `.spot[data-key="${String(seat)}"]`;
}

export function flying(landings: readonly Landing[], cue: Cue): () => void {
  return () => {
    if (landings.length === 0) return;
    const wait = waiting();
    launchAll(landings.map(landing => ({ ...landing, delay: wait })));
    sound([cue], wait + FLIGHT);
    hold(wait + FLIGHT);
  };
}

export function betsOf(players: readonly { readonly bet: number }[]): number[] {
  return players.map(({ bet }) => bet);
}

export function staked(old: readonly number[], now: readonly number[]): Landing[] {
  return now.flatMap((bet, seat) => (bet > entry(old, seat, 'bet') ? [{ selector: `${spotOf(seat)} .chips`, from: purse(seat) }] : []));
}
