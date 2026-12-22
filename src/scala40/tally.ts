import type { Room } from '../game/room.ts';
import type { Tally } from '../game/rules.ts';
import { tallied } from '../game/tally.ts';
import { winner } from './score.ts';
import type { Game } from './state.ts';

export function tally(before: Room<Game>, after: Room<Game>): Tally[] {
  const game = after.game;
  const ended = game !== null && (game.phase === 'scored' || game.phase === 'over');
  if (!ended || before.game?.phase === game.phase) return [];
  const outcome = game.outcome;
  if (outcome === null) throw new Error('an ended hand has no outcome');
  const over = game.phase === 'over';
  const champion = winner(game);
  return tallied(after.seats, seat => ({ played: over ? 1 : 0, won: over && champion === seat ? 1 : 0, closed: outcome.closer === seat ? 1 : 0 }));
}
