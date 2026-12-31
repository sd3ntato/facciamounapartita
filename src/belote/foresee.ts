import { entry } from '../game/errors.ts';
import type { Foresight } from '../game/foresight.ts';
import { allied } from '../game/pairing.ts';
import { bound, pointsIn } from './cards.ts';
import type { Play } from './moves.ts';
import { acceptable } from './play.ts';
import type { Game } from './state.ts';

function options(game: Game, seat: number): Play[] {
  const { phase, players, trick, trump } = game;
  if (phase === 'accept' || trump === null) return [{ type: 'pass' }, ...acceptable(game, players.length).map(suit => ({ type: 'accept' as const, suit }))];
  return bound({ hand: entry(players, seat, 'player').hand, trick, trump, seat, seats: players.length }).cards.map(card => ({ type: 'throw', card }));
}

export const SIGHT: Foresight<Game, Play> = {
  worlds: 30,
  rounds: 10,
  bond: allied,
  copy: game => ({ ...game, players: game.players.map(player => ({ ...player, hand: [...player.hand], won: [...player.won] })), stock: [...game.stock], trick: [...game.trick] }),
  known: ({ bidder, turned }, seat) => (bidder === null || bidder === seat ? [] : [turned]),
  options,
  gained: ({ players, trump, outcome }, seat) => {
    if (outcome !== null) return entry(outcome.sides, seat, 'side').gain / 2;
    return trump === null ? 0 : pointsIn(entry(players, seat, 'player').won, trump);
  },
};
