import { entry } from '../game/errors.ts';
import type { Foresight } from '../game/foresight.ts';
import { playable, thirdsIn, WHOLE } from './cards.ts';
import type { Play } from './moves.ts';
import { ledIn } from './play.ts';
import type { Game } from './state.ts';

export const SIGHT: Foresight<Game, Play> = {
  worlds: 8,
  rounds: 7,
  copy: game => ({ ...game, players: game.players.map(player => ({ ...player, hand: [...player.hand], won: [...player.won] })), stock: [...game.stock], trick: [...game.trick], drawn: [...game.drawn], calls: [...game.calls] }),
  known: ({ drawn }) => drawn.map(({ card }) => card),
  options: ({ players, trick }, seat) => playable(entry(players, seat, 'player').hand, ledIn(trick)).map(card => ({ type: 'throw', card })),
  gained: ({ players }, seat) => {
    const { won, called } = entry(players, seat, 'player');
    return thirdsIn(won) + WHOLE * called;
  },
};
