import { entry } from '../game/errors.ts';
import type { Foresight } from '../game/foresight.ts';
import { SUITS } from '../game/neapolitan.ts';
import { allied } from '../game/pairing.ts';
import { playable, thirdsIn, WHOLE } from '../tressette/cards.ts';
import { ledIn } from '../tressette/play.ts';
import type { Play } from './moves.ts';
import type { Game } from './state.ts';

export const SIGHT: Foresight<Game, Play> = {
  worlds: 10,
  rounds: 7,
  bond: allied,
  copy: game => ({ ...game, players: game.players.map(player => ({ ...player, hand: [...player.hand], won: [...player.won] })), stock: [...game.stock], trick: [...game.trick] }),
  known: () => [],
  options: ({ phase, players, trick }, seat) => (phase === 'name'
    ? SUITS.map(suit => ({ type: 'name', suit }))
    : playable(entry(players, seat, 'player').hand, ledIn(trick)).map(card => ({ type: 'throw', card }))),
  gained: ({ players }, seat) => {
    const { won, called } = entry(players, seat, 'player');
    return thirdsIn(won) + WHOLE * called;
  },
};
