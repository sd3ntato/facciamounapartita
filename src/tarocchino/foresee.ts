import { entry } from '../game/errors.ts';
import type { Foresight } from '../game/foresight.ts';
import { allied } from '../game/pairing.ts';
import { playable } from './cards.ts';
import { burials, prize } from './decide.ts';
import type { Play } from './moves.ts';
import type { Game } from './state.ts';

const WEIGHED = 5;

function options({ players, phase, trick }: Game, seat: number): Play[] {
  const { hand } = entry(players, seat, 'player');
  if (phase !== 'bury') return playable(hand, trick).map(card => ({ type: 'throw', card }));
  const light = burials(hand).slice(0, WEIGHED);
  return light.flatMap((one, index) => light.slice(index + 1).map((other): Play => ({ type: 'bury', cards: [one, other] })));
}

export const SIGHT: Foresight<Game, Play> = {
  worlds: 16,
  rounds: 5,
  bond: allied,
  copy: game => ({ ...game, players: game.players.map(player => ({ ...player, hand: [...player.hand], won: [...player.won] })), stock: [...game.stock], trick: [...game.trick] }),
  known: ({ dealer, stock }, seat) => (seat === dealer ? stock : []),
  options,
  gained: ({ players, stock, dealer }, seat) => [...entry(players, seat, 'player').won, ...seat === dealer ? stock : []].reduce((total, id) => total + prize(id), 0),
};
