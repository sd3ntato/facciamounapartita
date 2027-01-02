import { entry } from '../game/errors.ts';
import type { Foresight } from '../game/foresight.ts';
import { single } from '../game/pairing.ts';
import { playable } from '../tarocchino/cards.ts';
import { burials, prize } from '../tarocchino/decide.ts';
import { swapped } from '../terziglio/foresee.ts';
import { BURIED, contractsOver, declining } from './calling.ts';
import type { Play } from './moves.ts';
import type { Game } from './state.ts';

const WEIGHED = 10;

function options({ players, phase, best, trick }: Game, seat: number): Play[] {
  const { hand } = entry(players, seat, 'player');
  switch (phase) {
    case 'call': return [{ type: declining(best) }, ...contractsOver(best).map(contract => ({ type: 'bid' as const, contract }))];
    case 'bury': return swapped(burials(hand).slice(0, WEIGHED), BURIED).map(cards => ({ type: 'bury', cards }));
    default: return playable(hand, trick).map(card => ({ type: 'throw', card }));
  }
}

function prizes(ids: readonly number[]): number {
  return ids.reduce((total, id) => total + prize(id), 0);
}

export const SIGHT: Foresight<Game, Play> = {
  worlds: 12,
  rounds: 5,
  bond: single,
  copy: game => ({ ...game, players: game.players.map(player => ({ ...player, hand: [...player.hand], won: [...player.won] })), stock: [...game.stock], trick: [...game.trick] }),
  known: ({ best, stock }, seat) => (best?.seat === seat && best.contract === 'asking' ? stock : []),
  options,
  gained: ({ players, best, stock }, seat) => {
    if (best === null) return 0;
    const side = players.reduce((total, { won }, other) => total + (other === best.seat ? 1 : -1) * prizes(won), best.contract === 'asking' ? prizes(stock) : 0);
    return seat === best.seat ? 2 * side : -side;
  },
};
