import type { Room } from '../game/room.ts';
import type { Tally } from '../game/rules.ts';
import { tallied } from '../game/tally.ts';
import { outcome } from './score.ts';
import type { Game } from './state.ts';

export function tally(before: Room<Game>, after: Room<Game>): Tally[] {
  const ended = after.game === null || before.game?.phase === 'over' ? null : outcome(after.game);
  return ended === null ? [] : tallied(after.seats, seat => ({ played: 1, won: ended.winners.includes(seat) ? 1 : 0, closed: 0 }));
}
