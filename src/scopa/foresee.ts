import { entry } from '../game/errors.ts';
import type { Foresight } from '../game/foresight.ts';
import { optionsOf, SWEEP, total, worth } from './decide.ts';
import type { Play } from './moves.ts';
import type { Game } from './state.ts';

export const SIGHT: Foresight<Game, Play> = {
  worlds: 40,
  rounds: 3,
  copy: game => ({ ...game, players: game.players.map(player => ({ ...player, hand: [...player.hand], won: [...player.won], swept: [...player.swept] })), stock: [...game.stock], lying: [...game.lying] }),
  known: () => [],
  options: ({ players, lying }, seat) => optionsOf(entry(players, seat, 'player').hand, lying),
  gained: ({ players }, seat) => {
    const { won, swept } = entry(players, seat, 'player');
    return total(won, worth) + SWEEP * swept.length;
  },
};
