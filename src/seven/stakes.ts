import { entry } from '../game/errors.ts';
import type { Player } from './state.ts';

export const CHIPS = 100;
export const DOUBLE = 2;
export const HIGHEST_STAKE = 10;
export const HAND = 3;

type Better = Pick<Player, 'chips' | 'stake' | 'standing'>;

export function mostFor(players: readonly Better[], dealer: number, seat: number): number {
  const owed = players.reduce((sum, { stake, standing }) => sum + (standing === 'in' ? DOUBLE * stake : 0), 0);
  const waiting = players.filter(({ stake, standing }, other) => other !== seat && other !== dealer && standing === 'waiting' && stake === 0).length;
  const bank = Math.floor((entry(players, dealer, 'player').chips - owed) / DOUBLE) - waiting;
  return Math.min(HIGHEST_STAKE, entry(players, seat, 'player').chips, bank);
}
