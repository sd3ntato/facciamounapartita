import type { Room } from './room.ts';
import { winner } from './score.ts';

export interface Tally {
  readonly account: string;
  readonly played: number;
  readonly won: number;
  readonly closed: number;
}

export function tally(before: Room, after: Room): Tally[] {
  const game = after.game;
  const ended = game !== null && (game.phase === 'scored' || game.phase === 'over');
  if (!ended || before.game?.phase === game.phase) return [];
  const outcome = game.outcome;
  if (outcome === null) throw new Error('an ended hand has no outcome');
  const over = game.phase === 'over';
  const champion = winner(game);
  return after.seats.flatMap((seat, index): Tally[] => {
    const counts = { played: over ? 1 : 0, won: over && champion === index && !seat.covered ? 1 : 0, closed: outcome.closer === index && !seat.covered ? 1 : 0 };
    const counted = counts.played + counts.won + counts.closed > 0;
    return seat.account === null || !counted ? [] : [{ account: seat.account, ...counts }];
  });
}
