import { entry } from '../game/errors.ts';
import type { Foresight } from '../game/foresight.ts';
import { allied } from '../game/pairing.ts';
import { optionsOf, SWEEP, total, worth } from './decide.ts';
import type { Play } from './moves.ts';
import type { Game, ScopaName } from './state.ts';

export function sightOf(name: ScopaName): Foresight<Game, Play> {
  return {
    worlds: 40,
    rounds: 3,
    bond: allied,
    copy: game => ({ ...game, players: game.players.map(player => ({ ...player, hand: [...player.hand], won: [...player.won], swept: [...player.swept] })), stock: [...game.stock], lying: [...game.lying] }),
    known: ({ players }) => players.flatMap(({ hand, shown }) => (shown ? hand : [])),
    options: (game, seat) => optionsOf(entry(game.players, seat, 'player').hand, game, name),
    gained: ({ players }, seat) => {
      const { won, swept } = entry(players, seat, 'player');
      return total(won, id => worth(id, name)) + SWEEP * swept.length;
    },
  };
}
