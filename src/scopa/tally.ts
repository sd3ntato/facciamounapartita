import type { Room } from '../game/room.ts';
import type { Tally } from '../game/rules.ts';
import { tallied } from '../game/tally.ts';
import type { Game } from './state.ts';

export function tally(before: Room<Game>, after: Room<Game>): Tally[] {
  if (after.game?.phase !== 'over' || before.game?.phase === 'over') return [];
  const winners = after.game.outcome?.winners ?? [];
  return tallied(after.seats, seat => ({ played: 1, won: winners.includes(seat) ? 1 : 0, closed: 0 }));
}
