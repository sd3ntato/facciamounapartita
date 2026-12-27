import { entry } from '../game/errors.ts';
import type { Foresight } from '../game/foresight.ts';
import { allied } from '../game/pairing.ts';
import { worth } from './cards.ts';
import type { Play } from './moves.ts';
import type { Game } from './state.ts';

export const SIGHT: Foresight<Game, Play> = {
  worlds: 40,
  rounds: 4,
  bond: allied,
  copy: game => ({ ...game, players: game.players.map(({ hand, won }) => ({ hand: [...hand], won: [...won] })), stock: [...game.stock], trick: [...game.trick] }),
  known: ({ trump }) => [trump],
  options: ({ players }, seat) => entry(players, seat, 'player').hand.map(card => ({ type: 'throw', card })),
  gained: ({ players }, seat) => entry(players, seat, 'player').won.reduce((total, id) => total + worth(id), 0),
};
