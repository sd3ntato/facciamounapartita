import { entry } from '../game/errors.ts';
import type { Foresight } from '../game/foresight.ts';
import { single } from '../game/pairing.ts';
import type { Play } from './moves.ts';
import { allowed } from './play.ts';
import { shareOf } from './stakes.ts';
import type { Game } from './state.ts';

export const SIGHT: Foresight<Game, Play> = {
  worlds: 120,
  rounds: 5,
  bond: single,
  copy: game => ({ ...game, players: game.players.map(player => ({ ...player, hand: [...player.hand] })), stock: [...game.stock], trick: [...game.trick], gone: [...game.gone] }),
  known: () => [],
  options: ({ phase, players, trick, trump }, seat) => {
    if (phase === 'speak') return [{ type: 'enter' }, { type: 'pass' }];
    if (phase === 'offer') return [{ type: 'change' }, { type: 'pass' }];
    return allowed({ hand: entry(players, seat, 'player').hand, trick, trump }).map(card => ({ type: 'throw', card }));
  },
  gained: ({ phase, players, pot }, seat) => {
    const { chips, tricks } = entry(players, seat, 'player');
    return chips + (phase === 'play' || phase === 'taken' ? tricks * shareOf(pot) : 0);
  },
};
