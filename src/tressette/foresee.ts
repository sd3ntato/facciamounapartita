import { entry } from '../game/errors.ts';
import type { Foresight } from '../game/foresight.ts';
import { bondOf } from '../game/pairing.ts';
import { playable, thirdsIn, WHOLE } from './cards.ts';
import type { Play } from './moves.ts';
import { ledIn } from './play.ts';
import type { Game, TressetteName } from './state.ts';

export function sightOf(name: TressetteName): Foresight<Game, Play> {
  return {
    worlds: 8,
    rounds: 7,
    bond: bondOf(name),
    copy: game => ({ ...game, players: game.players.map(player => ({ ...player, hand: [...player.hand], won: [...player.won] })), stock: [...game.stock], trick: [...game.trick], drawn: [...game.drawn], calls: [...game.calls] }),
    known: ({ drawn }) => drawn.map(({ card }) => card),
    options: ({ players, trick }, seat) => playable(entry(players, seat, 'player').hand, ledIn(trick)).map(card => ({ type: 'throw', card })),
    gained: ({ players, outcome }, seat) => {
      const { won, called } = entry(players, seat, 'player');
      if (name === 'tressette-a-perdere') return outcome === null ? -thirdsIn(won) : -WHOLE * entry(outcome.counts, seat, 'count').points;
      return thirdsIn(won) + WHOLE * called;
    },
  };
}
