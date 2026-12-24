import { allied, leadersOf, together } from '../game/pairing.ts';
import { thirdsIn, WHOLE } from './cards.ts';
import type { Count, Game } from './state.ts';

export const TARGET = 21;

export function settle(game: Game, last: number): void {
  const seats = game.players.length;
  const taken = together(game.players.map(({ won }) => thirdsIn(won)));
  const counts = game.players.map(({ called }, seat): Count => {
    const thirds = taken[seat] ?? 0;
    const closing = allied(seat, last, seats);
    return { thirds, last: closing, called, points: Math.floor((thirds + (closing ? WHOLE : 0)) / WHOLE) + called };
  });
  game.players.forEach((player, seat) => { player.score += (counts[seat]?.points ?? 0) - player.called; });
  const scores = game.players.map(({ score }) => score);
  const winners = game.quick || Math.max(...scores) >= TARGET ? leadersOf(scores) : [];
  game.outcome = { counts, winners };
  game.phase = game.quick || winners.length > 0 ? 'over' : 'scored';
}
